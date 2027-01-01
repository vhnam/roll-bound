/// The sizes of the phone app. Colors are in `theme.dart`, copied from the web.
library;

import 'package:material_ui/material_ui.dart';

const bodyFont = 'Geist Mono';
const headingFont = 'Space Grotesk';

/// Gaps and padding.
abstract final class Space {
  static const xs = 4.0, sm = 8.0, md = 12.0, lg = 16.0, xl = 24.0;
}

/// A control is at least as tall as a phone's touch target.
const controlHeight = 48.0;
const iconSize = 20.0;

/// A screen's content is no wider than this on a tablet or in landscape.
const contentWidth = 600.0;

/// The web's components are `rounded-none`.
const squareShape = RoundedRectangleBorder();

TextStyle _style(double size, double line, {String font = bodyFont}) =>
    TextStyle(
      fontFamily: font,
      fontSize: size,
      height: line / size,
      letterSpacing: 0,
    );

/// The type scale. A screen uses these four roles.
final titleStyle = _style(20, 28, font: headingFont);
final headingStyle = _style(16, 24, font: headingFont);

/// Of text, buttons, labels and fields.
final fieldTextStyle = _style(14, 20);
final captionStyle = _style(12, 16);
