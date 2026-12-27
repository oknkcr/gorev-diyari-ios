import Foundation
import Security

/// Uygulama ile bileşenin ortak kutusu. Anahtar zinciri grubu App Group kaydı istemez.
/// Grup adı iki hedefin .entitlements dosyasında yazar, kodda verilmediği için ilk grup kullanılır.
enum SharedStore {
    private static let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "gorev-diyari",
        kSecAttrAccount as String: "gun",
    ]

    @discardableResult
    static func write(_ text: String) -> Bool {
        let value: [String: Any] = [
            kSecValueData as String: Data(text.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock,
        ]
        let status = SecItemUpdate(query as CFDictionary, value as CFDictionary)
        if status != errSecItemNotFound { return status == errSecSuccess }
        return SecItemAdd(query.merging(value) { $1 } as CFDictionary, nil) == errSecSuccess
    }

    static func read() -> String? {
        var request = query
        request[kSecReturnData as String] = true
        var item: CFTypeRef?
        guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}
