import Foundation

/// Strings owned by HPDesign components, resolved from this package's String Catalog.
/// Domain labels and action titles come from the caller.
enum L10n {
  static func resource(_ key: String.LocalizationValue) -> LocalizedStringResource {
    LocalizedStringResource(key, bundle: .module)
  }

  static func string(_ key: String.LocalizationValue, locale: Locale = .current) -> String {
    String(localized: key, bundle: .module, locale: locale)
  }
}
