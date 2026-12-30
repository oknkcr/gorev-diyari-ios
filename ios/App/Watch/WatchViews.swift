import SwiftUI

/// Saatteki liste. Resmini scripts/gorunum-resmi.swift çizebilir.
struct WatchList: View {
    var streak: Int
    var quests: [DayState.Quest]
    var working: Bool
    var hasState: Bool
    var english = false
    var complete: (DayState.Quest) -> Void

    /// Oyundan henüz bilgi gelmediyse saatin dili geçerlidir.
    private var startsInTurkish: Bool { Locale.preferredLanguages.first?.hasPrefix("tr") ?? true }
    private func say(_ turkish: String, _ other: String) -> String { english ? other : turkish }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if !hasState {
                Text(startsInTurkish ? "Görevlerin gelsin diye iPhone'da Görev Diyarı'nı bir kez aç." : "Open Realm of Duty once on your iPhone to get your quests.").font(.footnote)
            } else {
                Text("🔥 \(streak) \(say("gün", "days")) · \(quests.filter(\.d).count)/\(quests.count)")
                    .font(.system(.headline, design: .rounded)).foregroundStyle(.yellow)
                if working {
                    Text(say("Kahramanın çalışıyor. İşi bitince görev tamamlayabilirsin.", "Your hero is working. You can complete quests when the job ends.")).font(.footnote)
                }
                if quests.isEmpty { Text(say("Bugün için görev yok.", "No quests for today.")).font(.footnote) }
                ForEach(quests) { quest in
                    Button { complete(quest) } label: {
                        HStack {
                            Text(quest.d ? "✅" : quest.f == false ? "⏱️" : quest.e)
                            Text(quest.n).strikethrough(quest.d).lineLimit(2)
                            Spacer(minLength: 0)
                        }
                        .opacity(quest.d ? 0.55 : 1)
                    }
                    .disabled(quest.d || working)
                }
                if quests.contains(where: { !$0.d && $0.f == false }) {
                    Text(say("⏱️ işaretli görev, iPhone'da 5 dakika odaklanmadan bitirirsen ödül vermez.", "Quests marked ⏱️ give no reward unless you focus for 5 minutes on your iPhone first.")).font(.caption2).foregroundStyle(.secondary)
                }
                Text(say("Ödülünü almak için bugün iPhone'da oyunu aç.", "Open the game on your iPhone today to get your reward.")).font(.caption2).foregroundStyle(.secondary)
            }
        }
    }
}
