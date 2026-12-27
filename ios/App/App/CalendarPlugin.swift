import Capacitor
import EventKit

/// Önümüzdeki yedi günün takvim etkinliklerini verir. Yalnızca oyuncu isteyince okunur, telefondan çıkmaz.
@objc(CalendarPlugin)
final class CalendarPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CalendarPlugin"
    let jsName = "Agenda"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "events", returnType: CAPPluginReturnPromise)
    ]
    private let store = EKEventStore()

    /// state: "ok" ya da "denied".
    @objc func events(_ call: CAPPluginCall) {
        let answer: (Bool, Error?) -> Void = { [weak self] granted, _ in
            guard let self, granted else { return call.resolve(["state": "denied", "events": JSArray()]) }
            call.resolve(["state": "ok", "events": self.week()])
        }
        if #available(iOS 17, *) {
            store.requestFullAccessToEvents(completion: answer)
        } else {
            store.requestAccess(to: .event, completion: answer)
        }
    }

    private func week() -> JSArray {
        // Doğum günleri ve abone olunan takvimler (tatiller) görev değildir.
        let calendars = store.calendars(for: .event).filter { $0.type != .birthday && $0.type != .subscription }
        guard !calendars.isEmpty else { return [] }
        let now = Date()
        let range = store.predicateForEvents(withStart: now, end: now.addingTimeInterval(7 * 86400), calendars: calendars)
        return store.events(matching: range)
            .filter { $0.status != .canceled && $0.endDate > now }
            .sorted { $0.startDate < $1.startDate }
            .prefix(60)
            .map { event -> JSValue in
                let start = event.startDate.timeIntervalSince1970 * 1000
                return [
                    "id": (event.calendarItemIdentifier) + "@" + String(Int(start)),
                    "title": event.title ?? "",
                    "start": start,
                    "end": event.endDate.timeIntervalSince1970 * 1000,
                    "allDay": event.isAllDay,
                ] as JSObject
            }
    }
}
