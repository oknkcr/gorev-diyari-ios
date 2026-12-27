import Capacitor

/// Kaydın iCloud kopyası. iCloud anahtar-değer deposu en çok 1 MB tutar, kayıt sıkıştırılarak yazılır.
@objc(CloudPlugin)
final class CloudPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CloudPlugin"
    let jsName = "Cloud"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
    ]
    private let store = NSUbiquitousKeyValueStore.default
    private let limit = 900_000

    override func load() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(changed), name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: store)
        store.synchronize()
    }

    @objc private func changed() { notifyListeners("cloud", data: [:]) }

    /// ready: uygulamanın iCloud deposu izni var mı. Telefonda iCloud kapalıysa kopya yalnızca telefonda kalır. info: kopyanın özeti (JSON), kopya yoksa boş.
    @objc func info(_ call: CAPPluginCall) {
        let ready = store.synchronize()
        call.resolve(["ready": ready, "info": store.string(forKey: "bilgi") ?? ""])
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let packed = store.data(forKey: "kayit"),
              let data = try? (packed as NSData).decompressed(using: .zlib) as Data,
              let text = String(data: data, encoding: .utf8)
        else { return call.reject("kopya okunamadı") }
        call.resolve(["text": text])
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), let info = call.getString("info"),
              let packed = try? (Data(text.utf8) as NSData).compressed(using: .zlib) as Data, packed.count < limit
        else { return call.reject("kopya yazılamadı") }
        store.set(packed, forKey: "kayit")
        store.set(info, forKey: "bilgi")
        store.synchronize()
        call.resolve()
    }
}
