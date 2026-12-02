import SwiftUI

/// Color tokens from docs/05-design-system.md. Semantic system colors only; feature code
/// never uses hex. macOS values exist only so the package builds and tests on a Mac.
public enum HPColor {
  public static let accent = Color.purple
  public static let over = Color.orange

  public static let macroProtein = accent

  public static let confidenceHigh = Color.green
  public static let confidenceMedium = Color.orange
  public static let confidenceLow = Color.red

  #if canImport(UIKit)
    public static let macroFat = Color(uiColor: .systemGray)
    public static let macroCarbs = Color(uiColor: .systemGray3)
    public static let background = Color(uiColor: .systemGroupedBackground)
    public static let surface = Color(uiColor: .secondarySystemGroupedBackground)
    /// Track behind the calorie ring and macro progress bars.
    public static let track = Color(uiColor: .systemFill)
  #else
    public static let macroFat = Color(nsColor: .systemGray)
    public static let macroCarbs = Color(nsColor: .tertiaryLabelColor)
    public static let background = Color(nsColor: .windowBackgroundColor)
    public static let surface = Color(nsColor: .controlBackgroundColor)
    public static let track = Color(nsColor: .quaternaryLabelColor)
  #endif

  /// The plate's muted purple sprigs (`backend/public/plate.js`). The one literal color the
  /// design system allows, used only by the plate.
  static let plateOrnament = Color(red: 0x8A / 255, green: 0x63 / 255, blue: 0xA8 / 255)
}
