// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Vietnamese (`vi`).
class AppLocalizationsVi extends AppLocalizations {
  AppLocalizationsVi([String locale = 'vi']) : super(locale);

  @override
  String get email => 'Email';

  @override
  String get password => 'Mật khẩu';

  @override
  String get signIn => 'Đăng nhập';

  @override
  String get signOut => 'Đăng xuất';

  @override
  String get account => 'Tài khoản';

  @override
  String get webAccountHint =>
      'Tạo tài khoản và đặt lại mật khẩu trên trang web.';

  @override
  String get emailRequired => 'Nhập email của bạn.';

  @override
  String get passwordRequired => 'Nhập mật khẩu của bạn.';

  @override
  String get wrongCredentials => 'Email hoặc mật khẩu không đúng.';

  @override
  String get noConnection =>
      'Không kết nối được với Rollbound. Hãy kiểm tra mạng.';

  @override
  String get somethingWrong => 'Đã xảy ra lỗi. Hãy thử lại.';

  @override
  String get retry => 'Thử lại';

  @override
  String get restored => 'Tài khoản đã lưu trữ của bạn đã được khôi phục.';

  @override
  String get continueWithGoogle => 'Tiếp tục với Google';

  @override
  String get googleFailed =>
      'Đăng nhập bằng Google không thành công. Hãy thử lại.';

  @override
  String get usePassword =>
      'Email này đã có tài khoản dùng mật khẩu. Hãy đăng nhập bằng mật khẩu.';
}
