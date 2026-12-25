// system-safari.swift: somebody using Safari, for system-sale.test.py. It opens pages in WebKit, the engine in Safari and in every iPhone
// browser, and does what each line on its input says, one at a time. It answers every line with one of its own. No Xcode needed.
//   swiftc -O system-safari.swift -o /tmp/safari && /tmp/safari 1440 860 FOLDER
//   go URL    wait JS    do JS    say JS    snap FILE    errors    down FILE (where the next download goes)
//   keep      remember what's on this Mac's clipboard     clip   what's on it now, in base64     back   put it back
// `do` counts as the person's own press, which Safari wants before a page may copy. Only pages on this Mac can load.
import AppKit
import WebKit

let A = CommandLine.arguments, W = Double(A[1])!, H = Double(A[2])!

final class Buyer: NSObject, WKNavigationDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    var win: NSWindow!, web: WKWebView!, landed = false, errs: [String] = [], kept: [NSPasteboardItem] = [], to = "", got = ""
    let gate = DispatchSemaphore(value: 0)

    func open(_ rules: WKContentRuleList) {
        let c = WKWebViewConfiguration()
        c.websiteDataStore = .nonPersistent()                                                    // a browser nobody has used before
        c.userContentController.add(rules)
        c.userContentController.add(self, name: "err")
        c.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.err.postMessage(String(e.message||(e.target&&(e.target.src||e.target.href))||e)),true)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: c)
        if W < 700 { web.customUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" }
        web.navigationDelegate = self
        // the window sits off to the side, never in front of anything, so tell WebKit to treat it as one that can be seen
        let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
        if web.responds(to: sel) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(web.method(for: sel), to: F.self)(web, sel, false) }
        win = NSWindow(contentRect: NSRect(x: -5000, y: 100, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false)
        win.contentView = web; win.orderBack(nil)
        Thread.detachNewThread { while let line = readLine() { DispatchQueue.main.async { self.take(line) }; self.gate.wait() }; exit(0) }
    }
    func answer(_ s: String) { print(s.replacingOccurrences(of: "\n", with: " ")); fflush(stdout); gate.signal() }
    func until(_ js: String, _ last: Date, _ then: @escaping (Bool) -> Void) {                   // a page that's on its way to the next one answers with an error, which only means not yet
        web.evaluateJavaScript("Boolean(\(js))") { v, _ in
            if (v as? Bool) == true { then(true) } else if Date() > last { then(false) } else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { self.until(js, last, then) } }
        }
    }
    func take(_ line: String) {
        let at = line.firstIndex(of: " ") ?? line.endIndex, verb = String(line[..<at]), rest = at < line.endIndex ? String(line[line.index(after: at)...]) : ""
        let board = NSPasteboard.general
        switch verb {
        case "go": landed = false; web.load(URLRequest(url: URL(string: rest)!)); var n = 0
            func look() { n += 1; if landed { answer("ok") } else if n > 600 { answer("BAD it never loaded") } else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { look() } } }; look()
        case "wait": until(rest, Date().addingTimeInterval(120)) { self.answer($0 ? "ok" : "BAD waited two minutes") }
        case "do", "say": web.callAsyncJavaScript(rest, arguments: [:], in: nil, in: .page) { r in
            switch r { case .success(let v): self.answer(verb == "do" ? "ok" : "\(v)"); case .failure(let e): self.answer("BAD \(e)") } }
        case "snap": let s = WKSnapshotConfiguration(); s.snapshotWidth = NSNumber(value: W)
            web.takeSnapshot(with: s) { im, e in
                guard let t = im?.tiffRepresentation, let d = NSBitmapImageRep(data: t)?.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else { self.answer("BAD no picture"); return }
                try? d.write(to: URL(fileURLWithPath: rest)); self.answer("ok") }
        case "errors": answer(Array(Set(errs)).joined(separator: " | "))
        case "down": to = rest; got = ""; answer("ok")
        case "downloaded": answer(got)
        case "keep": kept = (board.pasteboardItems ?? []).map { old in let c = NSPasteboardItem(); for t in old.types { if let d = old.data(forType: t) { c.setData(d, forType: t) } }; return c }; answer("ok")
        case "clip": answer(Data((board.string(forType: .string) ?? "").utf8).base64EncodedString())
        case "back": board.clearContents(); if !kept.isEmpty { board.writeObjects(kept) }; answer("ok")
        default: exit(0)
        }
    }
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) { errs.append("\(m.body)") }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { landed = true }
    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler((r.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.hasPrefix("attachment") == true ? .download : .allow)
    }
    func webView(_ w: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) { got = "coming"; name = suggestedFilename; completionHandler(URL(fileURLWithPath: to)) }
    func downloadDidFinish(_ d: WKDownload) { got = name }
    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) { got = "BAD \(e.localizedDescription)" }
    var name = ""
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let buyer = Buyer()
let near = ["^http://localhost:", "^data:", "^blob:", "^about:"].map { "{\"trigger\":{\"url-filter\":\"\($0)\"},\"action\":{\"type\":\"ignore-previous-rules\"}}" }
let rules = "[{\"trigger\":{\"url-filter\":\".*\"},\"action\":{\"type\":\"block\"}}," + near.joined(separator: ",") + "]"
WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "this-mac-only", encodedContentRuleList: rules) { list, e in
    guard let list = list else { print("BAD the rules:", e as Any); exit(1) }
    buyer.open(list); print("ready"); fflush(stdout)
}
app.run()
