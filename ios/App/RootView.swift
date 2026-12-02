import HPDesign
import SwiftUI

/// Placeholder root screen with the plate logo. Replaced by the tab navigation (UI-02).
struct RootView: View {
  @State private var showsDiagnostics = false

  var body: some View {
    placeholder
      #if DEBUG
        .overlay(alignment: .topTrailing) {
          Button {
            showsDiagnostics = true
          } label: {
            Image(systemName: "stethoscope")
              .frame(minWidth: 44, minHeight: 44)
              .contentShape(.rect)
          }
          .accessibilityLabel(
            Text("spike.open", comment: "Debug button: opens device capability checks")
          )
          .padding()
        }
        .sheet(isPresented: $showsDiagnostics) {
          SpikeDiagnosticsView()
        }
      #endif
  }

  private var placeholder: some View {
    ContentUnavailableView {
      Label {
        Text(
          "root.placeholder.title",
          comment: "App name shown on the placeholder screen before the real UI exists"
        )
        .hpLargeTitle()
      } icon: {
        PlateView()
          .frame(width: 96)
      }
    } description: {
      Text(
        "root.placeholder.subtitle",
        comment: "Subtitle on the placeholder screen: the app is being rebuilt")
    }
  }
}

#Preview("Dark") {
  RootView()
    .tint(.purple)
    .preferredColorScheme(.dark)
}

#Preview("Light") {
  RootView()
    .tint(.purple)
    .preferredColorScheme(.light)
}
