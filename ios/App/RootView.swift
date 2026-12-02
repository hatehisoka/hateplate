import SwiftUI

/// Placeholder root screen (M0). Replaced by the tab navigation in M1.
struct RootView: View {
  var body: some View {
    ContentUnavailableView {
      Label {
        Text(
          "root.placeholder.title",
          comment: "App name shown on the placeholder screen before the real UI exists"
        )
        .fontDesign(.serif)
      } icon: {
        Image(systemName: "fork.knife")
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
