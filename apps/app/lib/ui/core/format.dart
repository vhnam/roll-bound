import 'package:intl/intl.dart';
import 'package:rollbound/ui/core/l10n/app_localizations.dart';

/// A calendar day from "yyyy-mm-dd", as the web's medium date style writes it.
String formatDate(String isoDate, String locale) =>
    DateFormat.yMMMd(locale).format(DateTime.parse(isoDate));

/// A moment as the phone's day and time of day.
String formatTime(DateTime time, String locale) =>
    DateFormat.yMMMd(locale).add_Hm().format(time.toLocal());

/// The day as the API writes it, "yyyy-mm-dd".
String isoDate(DateTime day) => day.toIso8601String().substring(0, 10);

/// An amount in its currency, written the way the language writes it.
String formatMoney(String amount, String currency, String locale) {
  final symbol = NumberFormat.simpleCurrency(
    locale: locale,
    name: currency,
  ).currencySymbol;
  return NumberFormat.currency(
    locale: locale,
    name: currency,
    // Many currencies are a bare "$": only the US dollar keeps it.
    symbol: symbol == r'$' && currency != 'USD' ? '$currency ' : symbol,
  ).format(num.parse(amount));
}

/// The contract's code “other” is also the fallback of a select message.
String selectKey(String code) => code == 'other' ? 'otherCode' : code;

/// “135”, “120”, “Sheet film”, “16 mm”.
String formatLabel(AppLocalizations text, String format) =>
    text.formatName(selectKey(format.replaceFirst('mm', ' mm')));

/// “50 mm”, “35–70 mm”.
String formatFocalLength(num min, num max) =>
    min == max ? '$min mm' : '$min–$max mm';

/// “f/1.8”, “f/3.5–4.5”.
String formatMaxAperture(num wide, num? tele) =>
    tele == null || tele == wide ? 'f/$wide' : 'f/$wide–$tele';

/// The web's `formatSpeed`: a speed as written on a dial, “1/125”, “0.7s”.
String formatSpeed(String speed) {
  final [numerator, denominator] = speed.split('/').map(int.parse).toList();
  if (numerator == 1 && denominator > 1) return speed;
  final seconds = double.parse((numerator / denominator).toStringAsFixed(3));
  return '${seconds == seconds.roundToDouble() ? seconds.round() : seconds}s';
}
