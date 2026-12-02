import Foundation
import Testing

@testable import HPCore

struct NutrientsTests {
  let rice = Per100(kcal: 130, proteinG: 2.7, fatG: 0.3, carbsG: 28)
  let chicken = Per100(kcal: 165, proteinG: 31, fatG: 3.6, carbsG: 0)

  @Test func scalesToGrams() {
    let totals = rice.scaled(toGrams: 150)
    #expect(totals.kcal == 195)
    #expect(abs(totals.proteinG - 4.05) < 1e-9)
  }

  @Test func itemTotalsSumAcrossMeal() {
    let items = [
      FoodItem(name: "Rice", grams: 150, per100: rice, origin: .ai),
      FoodItem(name: "Chicken", grams: 120, per100: chicken, origin: .user),
    ]
    let totals = items.totals
    #expect(abs(totals.kcal - 393) < 1e-9)
    #expect(abs(totals.proteinG - 41.25) < 1e-9)
    #expect(abs(totals.fatG - 4.77) < 1e-9)
    #expect(abs(totals.carbsG - 42) < 1e-9)
  }

  @Test func emptyMealIsZero() {
    #expect([FoodItem]().totals == .zero)
  }

  @Test(arguments: ItemOrigin.allCases)
  func onlyModelItemsAreReplaceable(origin: ItemOrigin) {
    #expect(origin.isReplaceableByAnalysis == [.ai, .question].contains(origin))
  }

  @Test func foodItemRoundTripsThroughJSON() throws {
    let item = FoodItem(
      name: "Yogurt", grams: 200, per100: Per100(kcal: 60, proteinG: 5, fatG: 2, carbsG: 6),
      confidence: .high, origin: .barcode, barcode: "4820000000000")
    let data = try JSONEncoder().encode(item)
    #expect(try JSONDecoder().decode(FoodItem.self, from: data) == item)
    #expect(String(decoding: data, as: UTF8.self).contains(#""origin":"barcode""#))
  }
}
