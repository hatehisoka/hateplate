import SwiftUI

/// The plate's own porcelain colors from `backend/public/plate.js`. The design system allows
/// these literals only for the plate artwork; they are not UI tokens.
enum PlatePalette {
  static let porcelain = rgb(0xFB, 0xFA, 0xF8)
  static let well = rgb(0xF3, 0xF1, 0xED)
  static let wellEdge = rgb(80, 60, 100).opacity(0.12)
  static let ornament = rgb(0x8A, 0x63, 0xA8)
  static let ornamentLight = rgb(0xB9, 0xA3, 0xCC)
  static let chipEdge = rgb(70, 55, 85).opacity(0.32)
  static let crack = rgb(0x4A, 0x42, 0x52)
  static let crackHighlight = Color.white.opacity(0.95)

  private static func rgb(_ red: Int, _ green: Int, _ blue: Int) -> Color {
    Color(red: Double(red) / 255, green: Double(green) / 255, blue: Double(blue) / 255)
  }
}
