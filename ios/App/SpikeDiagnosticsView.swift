#if DEBUG
  import FoundationModels
  import SwiftUI
  import UserNotifications

  /// Debug-only checks for the M0-7 spike (ADR-0005): Foundation Models and local notifications
  /// on a free Personal Team. Not compiled into Release builds.
  struct SpikeDiagnosticsView: View {
    @State private var notificationStatus: LocalizedStringResource = "spike.notifications.unknown"

    var body: some View {
      NavigationStack {
        List {
          Section("spike.section.foundationModels") {
            LabeledContent("spike.foundationModels.availability") {
              Text(foundationModelsStatus)
            }
          }
          Section("spike.section.notifications") {
            LabeledContent("spike.notifications.status") {
              Text(notificationStatus)
            }
            Button("spike.notifications.test") {
              Task { await scheduleTestNotification() }
            }
          }
        }
        .navigationTitle(Text("spike.title"))
        .navigationBarTitleDisplayMode(.inline)
      }
    }

    private var foundationModelsStatus: String {
      switch SystemLanguageModel.default.availability {
      case .available:
        String(localized: "spike.foundationModels.available")
      case .unavailable(let reason):
        String(localized: "spike.foundationModels.unavailable \(String(describing: reason))")
      }
    }

    private func scheduleTestNotification() async {
      let center = UNUserNotificationCenter.current()
      do {
        guard try await center.requestAuthorization(options: [.alert, .sound]) else {
          notificationStatus = "spike.notifications.denied"
          return
        }
        let content = UNMutableNotificationContent()
        content.title = String(localized: "spike.notifications.content")
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 5, repeats: false)
        try await center.add(
          UNNotificationRequest(identifier: "spike.test", content: content, trigger: trigger))
        notificationStatus = "spike.notifications.scheduled"
      } catch {
        notificationStatus = "spike.notifications.failed"
      }
    }
  }

  #Preview {
    SpikeDiagnosticsView()
      .preferredColorScheme(.dark)
  }
#endif
