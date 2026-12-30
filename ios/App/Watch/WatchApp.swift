import SwiftUI
import WatchKit

@main
struct GorevWatchApp: App {
    @StateObject private var store = WatchStore()

    var body: some Scene {
        WindowGroup {
            TimelineView(.periodic(from: .now, by: 15)) { timeline in
                ScrollView {
                    WatchList(
                        streak: store.state?.streak ?? 0,
                        quests: store.quests(at: timeline.date),
                        working: store.state?.work ?? false,
                        hasState: store.state != nil,
                        english: store.state?.l == "en"
                    ) { quest in
                        store.complete(quest)
                        WKInterfaceDevice.current().play(.success)
                    }
                    .padding(.horizontal, 4)
                }
            }
        }
    }
}
