import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:rollbound/shared/format/format.dart';

void main() {
  setUpAll(initializeDateFormatting);

  // intl separates an amount from its symbol with a no-break space.
  String money(String amount, String currency, String locale) =>
      formatMoney(amount, currency, locale).replaceAll('\u00a0', ' ');

  test('writes dates in the language', () {
    expect(formatDate('2026-03-05', 'en'), 'Mar 5, 2026');
    expect(formatDate('2026-03-05', 'vi'), '5 thg 3, 2026');
  });

  test('writes money in the currency and language', () {
    expect(money('1234.5', 'USD', 'en'), r'$1,234.50');
    expect(money('12.5', 'AUD', 'en'), 'AUD 12.50');
    expect(money('150000', 'VND', 'vi'), '150.000 ₫');
  });
}
