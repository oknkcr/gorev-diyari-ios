import SwiftUI

/// Saatteki liste. Resmini scripts/gorunum-resmi.swift çizebilir.
struct WatchList: View {
    var streak: Int
    var quests: [DayState.Quest]
    var waitUntil: Date?
    var working: Bool
    var hasState: Bool
    var complete: (DayState.Quest) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if !hasState {
                Text("Görevlerin gelsin diye iPhone'da Görev Diyarı'nı bir kez aç.").font(.footnote)
            } else {
                Text("🔥 \(streak) gün · \(quests.filter(\.d).count)/\(quests.count)")
                    .font(.system(.headline, design: .rounded)).foregroundStyle(.yellow)
                if working {
                    Text("Kahramanın çalışıyor. İşi bitince görev tamamlayabilirsin.").font(.footnote)
                } else if let waitUntil {
                    Text("Sıradaki görev için \(Text(timerInterval: Date()...max(Date(), waitUntil), countsDown: true))").font(.footnote)
                }
                if quests.isEmpty { Text("Bugün için görev yok.").font(.footnote) }
                ForEach(quests) { quest in
                    Button { complete(quest) } label: {
                        HStack {
                            Text(quest.d ? "✅" : quest.e)
                            Text(quest.n).strikethrough(quest.d).lineLimit(2)
                            Spacer(minLength: 0)
                        }
                        .opacity(quest.d ? 0.55 : 1)
                    }
                    .disabled(quest.d || working || waitUntil != nil)
                }
                Text("Ödülünü almak için bugün iPhone'da oyunu aç.").font(.caption2).foregroundStyle(.secondary)
            }
        }
    }
}
