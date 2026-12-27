import Foundation
import Security

/// Uygulama ile bileşenin ortak kutusu. Anahtar zinciri grubu App Group kaydı istemez.
/// Grup adı iki hedefin .entitlements dosyasında yazar, kodda verilmediği için ilk grup kullanılır.
enum SharedStore {
    enum Slot: String {
        /// Oyunun yazdığı günlük özet (DayState).
        case day = "gun"
        /// Bileşende işaretlenen, oyunun henüz işlemediği görevler ([Mark]).
        case marks = "isaret"
    }

    private static func query(_ slot: Slot) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "gorev-diyari",
            kSecAttrAccount as String: slot.rawValue,
        ]
    }

    @discardableResult
    static func write(_ text: String, to slot: Slot) -> Bool {
        let value: [String: Any] = [
            kSecValueData as String: Data(text.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock,
        ]
        let status = SecItemUpdate(query(slot) as CFDictionary, value as CFDictionary)
        if status != errSecItemNotFound { return status == errSecSuccess }
        return SecItemAdd(query(slot).merging(value) { $1 } as CFDictionary, nil) == errSecSuccess
    }

    static func read(_ slot: Slot) -> String? {
        var request = query(slot)
        request[kSecReturnData as String] = true
        var item: CFTypeRef?
        guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func readMarks() -> [Mark] {
        guard let data = read(.marks)?.data(using: .utf8) else { return [] }
        return (try? JSONDecoder().decode([Mark].self, from: data)) ?? []
    }

    static func writeMarks(_ marks: [Mark]) {
        guard let data = try? JSONEncoder().encode(marks) else { return }
        write(String(decoding: data, as: UTF8.self), to: .marks)
    }
}
