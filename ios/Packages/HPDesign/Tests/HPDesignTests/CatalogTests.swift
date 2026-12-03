import Foundation
import Testing

@testable import HPDesign

/// Every HPDesign string has uk + en, approved quips are verbatim, and the catalog is
/// compiled into the package bundle (so `bundle: .module` lookups work from the CLI too).
struct CatalogTests {
  struct Unit: Decodable {
    let state: String
    let value: String
  }
  struct Localization: Decodable { let stringUnit: Unit }
  struct Entry: Decodable { let localizations: [String: Localization] }
  struct Catalog: Decodable { let strings: [String: Entry] }

  static let catalogURL = URL(filePath: #filePath)
    .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    .appending(path: "Sources/HPDesign/Resources/Localizable.xcstrings")

  static func loadCatalog() throws -> Catalog {
    try JSONDecoder().decode(Catalog.self, from: Data(contentsOf: catalogURL))
  }

  @Test func everyKeyIsTranslatedInBothLanguages() throws {
    for (key, entry) in try Self.loadCatalog().strings {
      for language in ["en", "uk"] {
        let unit = entry.localizations[language]?.stringUnit
        #expect(unit?.state == "translated", "\(key) [\(language)]")
        #expect(unit?.value.isEmpty == false, "\(key) [\(language)]")
      }
    }
  }

  /// docs/05-design-system.md, "Голос hatePlate".
  @Test func approvedQuipIsVerbatim() throws {
    let quip = try #require(try Self.loadCatalog().strings["quip.shattered"])
    #expect(quip.localizations["uk"]?.stringUnit.value == "На щастя. Мабуть.")
    #expect(quip.localizations["en"]?.stringUnit.value == "For luck. Probably.")
  }

  /// SwiftPM in Xcode 26.6 (CI) copies the `.xcstrings` file instead of compiling it, so there
  /// is nothing to resolve there; Xcode 27 compiles it and runs this test.
  @Test(
    .enabled(if: Bundle.module.path(forResource: "Localizable", ofType: "xcstrings") == nil),
    arguments: [("uk", "Білки"), ("en", "Protein")])
  func compiledBundleResolvesLanguage(language: String, expected: String) throws {
    let path = try #require(Bundle.module.path(forResource: language, ofType: "lproj"))
    let bundle = try #require(Bundle(path: path))
    #expect(bundle.localizedString(forKey: "macro.protein", value: nil, table: nil) == expected)
  }
}
