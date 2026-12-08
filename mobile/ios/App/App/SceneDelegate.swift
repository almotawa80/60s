import UIKit
import Capacitor
import AuthenticationServices
import GameKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = Beat60sSafeSides(child: Beat60sViewController())
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/* الشاشة الخارجية في الآيفون Duo فيها شريط الساعة على اليمين (منطقة آمنة ٨٤ نقطة).
   الصفحة تنحط داخل الحدود الآمنة يمين ويسار (مثل الألعاب الثانية)، والباقي أسود.
   فوق وتحت تبقى كاملة عشان الصفحة نفسها تتعامل مع النوتش وشريط الهوم. */
class Beat60sSafeSides: UIViewController {
    let child: UIViewController
    init(child: UIViewController) { self.child = child; super.init(nibName: nil, bundle: nil) }
    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        addChild(child)
        child.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(child.view)
        NSLayoutConstraint.activate([
            child.view.topAnchor.constraint(equalTo: view.topAnchor),
            child.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            child.view.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            child.view.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor)
        ])
        child.didMove(toParent: self)
    }
    override var childForStatusBarStyle: UIViewController? { child }
    override var childForStatusBarHidden: UIViewController? { child }
    override var childForHomeIndicatorAutoHidden: UIViewController? { child }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { child.supportedInterfaceOrientations }
}

/* بلا مؤشر تمرير جانبي، وخلفية سوداء بدل الوميض الأبيض عند الفتح */
class Beat60sViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.scrollView.showsVerticalScrollIndicator = false
        webView?.scrollView.showsHorizontalScrollIndicator = false
        webView?.isOpaque = false
        webView?.backgroundColor = .black
        webView?.scrollView.backgroundColor = .black
        view.backgroundColor = .black
        bridge?.registerPluginInstance(Beat60sNativePlugin())
    }
}

/* إضافة محلية (window.Capacitor.Plugins.Beat60s):
   gameCenter: حساب اللاعب في Game Center بصمت + توقيع أبل للتحقق في السيرفر
   appleSignIn: نافذة «تسجيل الدخول مع Apple» الأصلية (للمعلم)
   webAuth: صفحة دخول آمنة (قوقل) ترجع للتطبيق عن طريق beat60s:// */
@objc(Beat60sNativePlugin)
public class Beat60sNativePlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "Beat60sNativePlugin"
    public let jsName = "Beat60s"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "gameCenter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appleSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "webAuth", returnType: CAPPluginReturnPromise)
    ]
    private var gcCalls: [CAPPluginCall] = []
    private var gcStarted = false
    private var gcLoginVC: UIViewController?
    private var gcDone = false
    private var appleCall: CAPPluginCall?
    private var webSession: ASWebAuthenticationSession?

    // ===== Game Center =====
    @objc func gameCenter(_ call: CAPPluginCall) {
        let interactive = call.getBool("interactive") ?? false
        DispatchQueue.main.async {
            let p = GKLocalPlayer.local
            if p.isAuthenticated { self.gcVerify([call]); return }
            if interactive, let vc = self.gcLoginVC {
                self.gcCalls.append(call); self.gcLoginVC = nil
                self.bridge?.viewController?.present(vc, animated: true); return
            }
            if self.gcStarted {
                if self.gcLoginVC != nil || self.gcDone { call.resolve(["ok": false, "err": "not_signed_in"]) } else { self.gcCalls.append(call) }
                return
            }
            self.gcStarted = true
            self.gcCalls.append(call)
            p.authenticateHandler = { vc, error in
                DispatchQueue.main.async {
                    if let vc = vc { self.gcLoginVC = vc; self.gcFlush("not_signed_in"); return }
                    if GKLocalPlayer.local.isAuthenticated { let c = self.gcCalls; self.gcCalls = []; self.gcVerify(c) }
                    else { self.gcDone = true; self.gcFlush(error == nil ? "not_signed_in" : "gc_off") }
                }
            }
        }
    }
    private func gcFlush(_ err: String) {
        let c = gcCalls; gcCalls = []
        c.forEach { $0.resolve(["ok": false, "err": err]) }
    }
    private func gcVerify(_ calls: [CAPPluginCall]) {
        if calls.isEmpty { return }
        let p = GKLocalPlayer.local
        p.fetchItems(forIdentityVerificationSignature: { url, sig, salt, ts, err in
            DispatchQueue.main.async {
                guard err == nil, let url = url, let sig = sig, let salt = salt else {
                    calls.forEach { $0.resolve(["ok": false, "err": "gc_sign"]) }; return
                }
                let r: [String: Any] = [
                    "ok": true,
                    "teamPlayerID": p.teamPlayerID,
                    "publicKeyUrl": url.absoluteString,
                    "signature": sig.base64EncodedString(),
                    "salt": salt.base64EncodedString(),
                    "timestamp": String(ts),
                    "bundleId": Bundle.main.bundleIdentifier ?? ""
                ]
                calls.forEach { $0.resolve(r) }
            }
        })
    }

    // ===== Sign in with Apple =====
    @objc func appleSignIn(_ call: CAPPluginCall) {
        let nonce = call.getString("nonce") ?? ""
        DispatchQueue.main.async {
            self.appleCall = call
            let req = ASAuthorizationAppleIDProvider().createRequest()
            req.requestedScopes = [.fullName, .email]
            req.nonce = nonce
            let c = ASAuthorizationController(authorizationRequests: [req])
            c.delegate = self
            c.presentationContextProvider = self
            c.performRequests()
        }
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential, let t = cred.identityToken, let tok = String(data: t, encoding: .utf8) else {
            appleCall?.resolve(["ok": false, "err": "no_token"]); appleCall = nil; return
        }
        let name = [cred.fullName?.givenName, cred.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
        appleCall?.resolve(["ok": true, "token": tok, "name": name, "email": cred.email ?? ""]); appleCall = nil
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let cancel = (error as? ASAuthorizationError)?.code == .canceled
        appleCall?.resolve(["ok": false, "err": cancel ? "cancel" : error.localizedDescription]); appleCall = nil
    }
    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    // ===== صفحة دخول آمنة (قوقل) =====
    @objc func webAuth(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let u = URL(string: s), u.scheme == "https" else { call.resolve(["ok": false, "err": "bad_url"]); return }
        DispatchQueue.main.async {
            let ses = ASWebAuthenticationSession(url: u, callbackURLScheme: "beat60s") { cb, err in
                self.webSession = nil
                if let cb = cb { call.resolve(["ok": true, "url": cb.absoluteString]); return }
                let cancel = (err as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                call.resolve(["ok": false, "err": cancel ? "cancel" : (err?.localizedDescription ?? "fail")])
            }
            ses.presentationContextProvider = self
            self.webSession = ses
            ses.start()
        }
    }
    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}
