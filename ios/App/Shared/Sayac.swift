import ActivityKit
import Foundation

/// Kilit ekranındaki canlı sayaç: odak süresi ya da süren iş. Uygulama başlatır, bileşen çizer.
@available(iOS 16.2, *)
struct SayacAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var start: Date
        var end: Date
    }

    /// Aynı sayaç yeniden başlatılmasın diye: tür ve başlangıç anı.
    var key: String
    var emoji: String
    var title: String
    /// Süre dolunca yazılan cümle.
    var done: String
    /// Sayacın altında yazan oyun adı ve kısa "bitti" yazısı, oyunun dilinde.
    var game: String
    var over: String
}
