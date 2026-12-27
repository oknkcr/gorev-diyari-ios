// Ana ekran bileşeni ve saat listesinin resmini Mac'te çizer. Derleme testi "ekran" dalına koyar.
import AppKit
import SwiftUI

@main
struct Resim {
    @MainActor static func main() throws {
        let names: [(String, String, Bool)] = [("💪", "Spor salonu", true), ("📖", "20 sayfa kitap oku", false), ("🧘", "Meditasyon", false), ("💧", "Bol su iç", false), ("🧹", "Odayı topla", false)]
        let quests = names.enumerated().map { DayState.Quest(id: "\($0.offset)", n: $0.element.1, e: $0.element.0, d: $0.element.2, r: true, w: nil) }
        let state = DayState(day: DayState.key(Date()), name: "Deneme", level: 7, streak: 12, next: 0, work: false, ack: 0, quests: quests)
        let full = DaySummary(state: state, date: Date()), empty = DaySummary(state: nil, date: Date())
        let view = HStack(alignment: .top, spacing: 20) {
            VStack(spacing: 20) {
                HStack(spacing: 20) {
                    SmallWidgetView(summary: full).padding().frame(width: 158, height: 158).background(WidgetColors.background)
                    SmallWidgetView(summary: empty).padding().frame(width: 158, height: 158).background(WidgetColors.background)
                }
                MediumWidgetView(summary: full) { $1 }.padding().frame(width: 338, height: 158).background(WidgetColors.background)
                LockWidgetView(summary: full).frame(width: 160, height: 72).foregroundStyle(.white)
            }
            WatchList(streak: 12, quests: quests, waitUntil: nil, working: false, hasState: true) { _ in }
                .frame(width: 190).padding(6).foregroundStyle(.white)
        }
        .padding(20).background(Color.black).environment(\.colorScheme, .dark)
        let renderer = ImageRenderer(content: view)
        renderer.scale = 2
        guard let image = renderer.cgImage, let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else { fatalError("Resim çizilemedi") }
        try png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
    }
}
