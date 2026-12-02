import Testing

@testable import HPDesign

struct ToastTests {
  @Test func plainToastIsShort() {
    #expect(Toast("Saved").duration == .seconds(2.5))
  }

  /// "Повернути" after delete (TODAY-04) needs time to reach.
  @Test func toastWithActionStaysLonger() {
    #expect(Toast("Deleted", action: ToastAction("Undo") {}).duration == .seconds(5))
  }

  @Test func shatteredIsAQuip() {
    let toast = Toast.shattered
    #expect(toast.style == .quip)
    #expect(toast.message.key == "quip.shattered")
  }

  @Test func equalityIsByIdentity() {
    #expect(Toast("Same") != Toast("Same"))
  }
}
