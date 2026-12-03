import SwiftUI

/// Draws the plate from `PlateGeometry` into a square Canvas, showing cracks up to `crackLevel`.
struct PlateArtwork: View {
  var crackLevel = 0

  var body: some View {
    Canvas { context, size in
      let scale = min(size.width, size.height) / PlateGeometry.viewBox
      context.scaleBy(x: scale, y: scale)
      Self.draw(in: &context, crackLevel: crackLevel)
    }
    .aspectRatio(1, contentMode: .fit)
  }

  static func draw(in context: inout GraphicsContext, crackLevel: Int) {
    let outline = polygon(PlateGeometry.outline)
    context.fill(outline, with: .color(PlatePalette.porcelain))

    var inner = context
    inner.clip(to: outline)
    for stroke in PlateGeometry.brushStrokes {
      var path = Path()
      path.move(to: stroke.from)
      path.addLine(to: stroke.to)
      inner.stroke(
        path, with: .color(PlatePalette.ornamentLight.opacity(stroke.opacity)),
        style: StrokeStyle(lineWidth: stroke.width, lineCap: .round))
    }
    for degrees in PlateGeometry.sprigAngles {
      drawSprig(in: inner, at: degrees)
    }
    let center = PlateGeometry.point(0, 0)
    let well = Path(
      ellipseIn: CGRect(origin: center, size: .zero).insetBy(
        dx: -PlateGeometry.wellRadius, dy: -PlateGeometry.wellRadius))
    inner.fill(well, with: .color(PlatePalette.well))
    inner.stroke(well, with: .color(PlatePalette.wellEdge), lineWidth: 1)

    context.stroke(
      polyline(PlateGeometry.rim), with: .color(PlatePalette.ornament), lineWidth: 1.1)
    let chipEdge = [PlateGeometry.rim.last, PlateGeometry.rim.first].compactMap { $0 }
    context.stroke(
      polyline([chipEdge[0]] + PlateGeometry.chipPoints + [chipEdge[1]]),
      with: .color(PlatePalette.chipEdge),
      style: StrokeStyle(lineWidth: 0.8, lineJoin: .round))

    for (level, cracks) in PlateGeometry.crackLevels.enumerated() where level <= crackLevel {
      let width = level == 0 ? 1.1 : 0.95
      for crack in cracks {
        let path = polyline(crack)
        let style = StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round)
        context.stroke(
          path.offsetBy(dx: 0.5, dy: 0.7), with: .color(PlatePalette.crackHighlight),
          style: StrokeStyle(lineWidth: width + 1, lineCap: .round, lineJoin: .round))
        context.stroke(path, with: .color(PlatePalette.crack), style: style)
      }
    }
  }

  private static func drawSprig(in context: GraphicsContext, at degrees: Double) {
    var sprig = context
    let origin = PlateGeometry.point(PlateGeometry.sprigRadius, degrees)
    sprig.translateBy(x: origin.x, y: origin.y)
    sprig.rotate(by: .degrees(degrees + 90))
    sprig.scaleBy(x: 0.68, y: 0.68)

    var stem = Path()
    stem.move(to: CGPoint(x: -14, y: 0))
    stem.addCurve(
      to: CGPoint(x: 14, y: 0), control1: CGPoint(x: -6, y: -3), control2: CGPoint(x: 6, y: -3))
    sprig.stroke(
      stem, with: .color(PlatePalette.ornament),
      style: StrokeStyle(lineWidth: 1.6, lineCap: .round))

    for (dx, side) in [(-9.0, 1.0), (-3, -1), (4, 1), (10, -1)] {
      let leafCenter = CGPoint(x: dx, y: -3 * side - 1)
      var leaf = sprig
      leaf.translateBy(x: leafCenter.x, y: leafCenter.y)
      leaf.rotate(by: .degrees(-30 * side))
      leaf.fill(
        Path(ellipseIn: CGRect(x: -3.4, y: -1.6, width: 6.8, height: 3.2)),
        with: .color(PlatePalette.ornament.opacity(0.85)))
    }
    sprig.stroke(
      Path(ellipseIn: CGRect(x: -2.6, y: -3.6, width: 5.2, height: 5.2)),
      with: .color(PlatePalette.ornament), lineWidth: 1.3)
    sprig.fill(
      Path(ellipseIn: CGRect(x: -0.9, y: -1.9, width: 1.8, height: 1.8)),
      with: .color(PlatePalette.ornament))
  }

  nonisolated static func polyline(_ points: [CGPoint]) -> Path {
    var path = Path()
    path.addLines(points)
    return path
  }

  nonisolated static func polygon(_ points: [CGPoint]) -> Path {
    var path = polyline(points)
    path.closeSubpath()
    return path
  }
}

/// Static plate for the logo and empty states; decorative, hidden from VoiceOver.
public struct PlateView: View {
  public init() {}

  public var body: some View {
    PlateArtwork()
      .accessibilityHidden(true)
  }
}

#Preview("Dark", traits: .sizeThatFitsLayout) {
  HStack(spacing: 24) {
    PlateView().frame(width: 120)
    PlateArtwork(crackLevel: 4).frame(width: 120)
  }
  .padding()
  .background(.black)
}

#Preview("Light", traits: .sizeThatFitsLayout) {
  PlateView()
    .frame(width: 200)
    .padding()
    .background(HPColor.background)
    .preferredColorScheme(.light)
}
