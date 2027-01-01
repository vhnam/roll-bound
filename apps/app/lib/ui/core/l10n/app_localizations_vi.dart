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
  String get language => 'Ngôn ngữ';

  @override
  String get languageFailed =>
      'Không thể lưu ngôn ngữ. Cần có kết nối để đổi ngôn ngữ.';

  @override
  String get signOut => 'Đăng xuất';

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
  String get needsConnection =>
      'Điện thoại này chưa lưu gì. Hãy kết nối để tải sổ phim của bạn.';

  @override
  String get connectionNeeded => 'Cần có kết nối.';

  @override
  String missingChoices(String names) {
    return 'Chưa lưu trên điện thoại này: $names.';
  }

  @override
  String get labs => 'Phòng lab';

  @override
  String get scanners => 'Máy quét';

  @override
  String get signInNeedsConnection =>
      'Không kết nối được với Rollbound. Cần có kết nối để đăng nhập.';

  @override
  String get accountNeedsConnection =>
      'Không kết nối được với Rollbound. Cần có kết nối để quản lý tài khoản.';

  @override
  String savedCopy(String time) {
    return 'Bản đã lưu, đọc lúc $time.';
  }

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

  @override
  String get rolls => 'Cuộn phim';

  @override
  String get searchRolls => 'Mã ngắn, loại phim, máy ảnh hoặc lab';

  @override
  String get clearSearch => 'Xóa tìm kiếm';

  @override
  String get available => 'Có sẵn';

  @override
  String get allRolls => 'Tất cả';

  @override
  String get rollsFailed => 'Không tải được các cuộn phim.';

  @override
  String get noStock => 'Không có phim trong kho';

  @override
  String get noRollsFound => 'Không tìm thấy cuộn phim';

  @override
  String get rollGone => 'Không tìm thấy cuộn phim này. Có thể nó đã bị xóa.';

  @override
  String get rollNeverAdded =>
      'Cuộn phim này chưa từng được thêm. Lần thêm đó đã bị xóa khỏi điện thoại này.';

  @override
  String get expired => 'Hết hạn';

  @override
  String get expiresSoon => 'Sắp hết hạn';

  @override
  String get digitized => 'Đã số hóa';

  @override
  String get stockArchived => 'Loại phim đã lưu trữ';

  @override
  String get notRecorded => 'Chưa ghi nhận';

  @override
  String get cleared => 'Đã xóa';

  @override
  String get cameraNotRecorded => 'Chưa ghi nhận máy ảnh';

  @override
  String get labNotRecorded => 'Chưa ghi nhận lab';

  @override
  String get selfDeveloped => 'Tự tráng';

  @override
  String get selfScanned => 'Tự scan';

  @override
  String get archived => 'Đã lưu trữ';

  @override
  String get filmStock => 'Loại phim';

  @override
  String get exposureCapacity => 'Số kiểu chụp';

  @override
  String get shootingIso => 'ISO chụp';

  @override
  String get developmentProcess => 'Quy trình tráng phim';

  @override
  String get development => 'Tráng phim';

  @override
  String get developmentBy => 'Nơi tráng phim';

  @override
  String get submissionDate => 'Ngày gửi';

  @override
  String get pushPull => 'Push/pull';

  @override
  String get negativeCode => 'Mã âm bản của lab';

  @override
  String get processingNotes => 'Ghi chú khi tráng';

  @override
  String get developedDate => 'Ngày tráng xong';

  @override
  String get processingCost => 'Chi phí tráng phim';

  @override
  String get scans => 'Lịch sử scan';

  @override
  String get scan => 'Lần scan';

  @override
  String get method => 'Cách scan';

  @override
  String get provider => 'Bên thực hiện';

  @override
  String get scanner => 'Máy scan';

  @override
  String get date => 'Ngày';

  @override
  String get cost => 'Chi phí';

  @override
  String get notes => 'Ghi chú';

  @override
  String get purchase => 'Mua, hạn dùng và ghi chú';

  @override
  String get dateReceived => 'Ngày nhận';

  @override
  String get source => 'Nơi mua hoặc nhận phim';

  @override
  String get price => 'Giá mỗi cuộn';

  @override
  String get expiry => 'Hạn dùng';

  @override
  String get loading => 'Lắp phim';

  @override
  String get camera => 'Máy ảnh';

  @override
  String get cameraMount => 'Ngàm máy ảnh đã ghi';

  @override
  String get lenses => 'Ống kính';

  @override
  String get lensesOptional => 'Ống kính (không bắt buộc)';

  @override
  String get lensesFailed => 'Không tải được các ống kính của bạn.';

  @override
  String get noLensForMount => 'Không có ống kính nào cùng ngàm này.';

  @override
  String get showOtherMounts => 'Hiện các ống kính ngàm khác';

  @override
  String get mountHelp =>
      'Ống kính cùng ngàm thường lắp vừa máy. Tuy nhiên, khả năng lấy nét tự động, đo sáng, điều khiển khẩu độ và liên kết với bộ đo xa có thể khác nhau.';

  @override
  String get sameMount => 'Cùng ngàm';

  @override
  String get lensMounts => 'Ngàm ống kính đã ghi';

  @override
  String get cameraFormat => 'Khổ phim của máy ảnh đã ghi';

  @override
  String get loadedDate => 'Ngày lắp phim';

  @override
  String get unloadedDate => 'Ngày tháo phim';

  @override
  String get exposedFrames => 'Số kiểu đã chụp';

  @override
  String get shootingNotes => 'Ghi chú khi chụp';

  @override
  String rollStatus(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'inStock': 'Trong kho',
      'loaded': 'Đã lắp',
      'exposed': 'Đã chụp',
      'sentToLab': 'Đã gửi lab',
      'developed': 'Đã tráng',
      'discarded': 'Đã bỏ',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String formatName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'sheet': 'Phim tấm',
      'perBack': 'Tùy loại lưng phim',
      'otherCode': 'Khác',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String processName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'blackAndWhite': 'Đen trắng',
      'otherCode': 'Khác',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String scanMethod(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'scanner': 'Máy scan',
      'camera': 'Máy ảnh',
      'unknown': 'Không rõ',
      'other': 'Khác',
    });
    return '$_temp0';
  }

  @override
  String framesOf(int frames, int capacity) {
    return '$frames trên $capacity';
  }

  @override
  String get roll => 'Cuộn phim';

  @override
  String get home => 'Trang chủ';

  @override
  String shootingIsoValue(String iso) {
    return 'ISO chụp $iso';
  }

  @override
  String get shootingIsoNotRecorded => 'Chưa ghi nhận ISO chụp';

  @override
  String get submissionDateNotRecorded => 'Chưa ghi nhận ngày gửi';

  @override
  String daysAtLab(int days) {
    return 'Đã gửi $days ngày';
  }

  @override
  String get completed => 'Hoàn thành';

  @override
  String get shootFirst => 'Nên chụp trước';

  @override
  String expiringGroup(int count, String date) {
    return '$count cuộn · hạn sớm nhất $date';
  }

  @override
  String get noCamera => 'Hãy thêm máy ảnh trên trang web để có thể lắp phim.';

  @override
  String get noRollsYet => 'Chưa có cuộn phim nào';

  @override
  String get loadRoll => 'Lắp phim';

  @override
  String get unloadRoll => 'Tháo phim';

  @override
  String get saveLoading => 'Lưu thông tin lắp phim';

  @override
  String get saveUnloading => 'Lưu thông tin tháo phim';

  @override
  String get rollLoaded => 'Đã lắp cuộn phim.';

  @override
  String get rollUnloaded => 'Đã tháo cuộn phim.';

  @override
  String get chooseCamera => 'Hãy chọn máy ảnh.';

  @override
  String get noCompatibleCamera =>
      'Không có máy ảnh nào dùng được khổ phim này. Hãy thêm trên trang web.';

  @override
  String get camerasFailed => 'Không tải được các máy ảnh của bạn.';

  @override
  String get previouslyOwned => 'Từng sở hữu';

  @override
  String cameraHasLoaded(String title) {
    return 'Đang lắp $title';
  }

  @override
  String backConfirmed(String format) {
    return 'Tôi đã kiểm tra và xác nhận lưng phim dùng được phim khổ $format';
  }

  @override
  String get confirmBack =>
      'Hãy xác nhận lưng phim của máy phù hợp với khổ phim này.';

  @override
  String get clearDate => 'Xóa ngày';

  @override
  String numberBetween(int min, int max) {
    return 'Nhập số nguyên từ $min đến $max.';
  }

  @override
  String get rollChanged =>
      'Thông tin cuộn phim đã thay đổi. Hãy kiểm tra trước khi thử lại.';

  @override
  String get cameraInUse => 'Máy ảnh này đang lắp một cuộn phim khác.';

  @override
  String get actionNotAllowed => 'Không thể thực hiện thao tác này.';

  @override
  String get checkFields =>
      'Máy chủ từ chối. Hãy kiểm tra các trường được đánh dấu.';

  @override
  String get actionForbidden =>
      'Chưa lưu. Bạn không có quyền thực hiện việc này.';

  @override
  String get actionRefused => 'Chưa lưu. Đã xảy ra lỗi. Hãy thử lại.';

  @override
  String get invalidValue => 'Hãy kiểm tra giá trị này.';

  @override
  String get developedBeforeSubmitted => 'Nhập ngày từ ngày gửi trở đi.';

  @override
  String get developedAfterScan => 'Nhập ngày không sau ngày của các lần scan.';

  @override
  String get scannedBeforeDeveloped => 'Nhập ngày từ ngày tráng xong trở đi.';

  @override
  String get unloadedBeforeLoaded => 'Nhập ngày từ ngày lắp phim trở đi.';

  @override
  String get sendToLab => 'Gửi đến lab';

  @override
  String get markDeveloped => 'Đánh dấu đã tráng';

  @override
  String get saveAsSent => 'Xác nhận đã gửi lab';

  @override
  String get saveAsDeveloped => 'Xác nhận đã tráng phim';

  @override
  String get rollSentToLab => 'Đã gửi cuộn phim đến lab.';

  @override
  String get rollDeveloped => 'Đã đánh dấu cuộn phim là đã tráng.';

  @override
  String get lab => 'Lab';

  @override
  String get chooseLab => 'Chọn một lab.';

  @override
  String get labsFailed => 'Không tải được các lab.';

  @override
  String get mine => 'Của tôi';

  @override
  String get permanentlyClosed => 'Đóng cửa vĩnh viễn';

  @override
  String labConfirmed(String processes, String pushPull) {
    return 'Đã xác nhận tại đây: $processes. Push/pull: $pushPull.';
  }

  @override
  String get developmentNotRecorded => 'chưa ghi nhận việc tráng phim';

  @override
  String get notConfirmed => 'Chưa được xác nhận tại lab này';

  @override
  String serviceAnswer(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'yes': 'có',
      'no': 'không',
      'other': 'chưa ghi nhận',
    });
    return '$_temp0';
  }

  @override
  String get currency => 'Đơn vị tiền tệ';

  @override
  String get currencyHint => 'VD: USD';

  @override
  String get costBoth =>
      'Nhập cả chi phí và đơn vị tiền tệ, hoặc để trống cả hai.';

  @override
  String get amountFormat => 'Nhập một số, ví dụ 12.50.';

  @override
  String get currencyFormat => 'Nhập mã ba chữ cái, ví dụ USD.';

  @override
  String get addRolls => 'Thêm cuộn phim';

  @override
  String get format => 'Khổ phim';

  @override
  String get chooseStock => 'Chọn một loại phim.';

  @override
  String get chooseFormat => 'Chọn một khổ phim.';

  @override
  String get stockHelp =>
      'Không có trong danh sách? Hãy thêm loại phim trên web.';

  @override
  String get stocksFailed => 'Không tải được các loại phim.';

  @override
  String get quantity => 'Số lượng';

  @override
  String get fillWith => 'Điền nhanh:';

  @override
  String get capacity120Help =>
      'Số kiểu chụp tùy thuộc vào máy ảnh hoặc lưng phim bạn dùng.';

  @override
  String get expiryYear => 'Năm hết hạn';

  @override
  String get expiryMonth => 'Tháng hết hạn';

  @override
  String get expiryYearRequired => 'Nhập năm hết hạn.';

  @override
  String get priceBoth =>
      'Nhập cả giá và đơn vị tiền tệ, hoặc để trống cả hai.';

  @override
  String rollsAdded(int count, String title) {
    return 'Đã thêm $count cuộn $title.';
  }

  @override
  String get alreadyAdded =>
      'Một số cuộn trong lần này đã được thêm. Hãy kiểm tra danh sách cuộn phim trước khi thêm nữa.';

  @override
  String get leaveTitle => 'Rời đi mà không lưu?';

  @override
  String get leaveLost => 'Các thay đổi của bạn trên trang này sẽ bị mất.';

  @override
  String get leaveUnconfirmed =>
      'Chưa xác nhận được lần lưu gần nhất. Các thay đổi vẫn có thể được lưu.';

  @override
  String get stay => 'Ở lại';

  @override
  String get leave => 'Rời đi';

  @override
  String get discardRoll => 'Bỏ cuộn phim';

  @override
  String get discardReason => 'Lý do';

  @override
  String get enterReason => 'Nhập lý do.';

  @override
  String get reasonTooLong =>
      'Ghi chú và lý do cộng lại vượt quá 2.000 ký tự. Hãy rút ngắn lý do.';

  @override
  String get saveDiscard => 'Xác nhận bỏ cuộn phim';

  @override
  String get rollDiscarded => 'Đã bỏ cuộn phim.';

  @override
  String get returnToStock => 'Trả về kho';

  @override
  String get rollReturned => 'Đã trả cuộn phim về kho.';

  @override
  String get emailPlaceholder => 'VD: hello@example.com';

  @override
  String get passwordPlaceholder => 'Mật khẩu của bạn';

  @override
  String get filmStockPlaceholder => 'Tìm loại phim';

  @override
  String get formatPlaceholder => 'Chọn định dạng…';

  @override
  String get quantityPlaceholder => 'VD: 1';

  @override
  String get framesPlaceholder => 'VD: 36';

  @override
  String get isoPlaceholder => 'VD: 400';

  @override
  String get expiryYearPlaceholder => 'VD: 2028';

  @override
  String get sourcePlaceholder => 'VD: Cửa hàng máy ảnh hoặc quà tặng';

  @override
  String get pricePlaceholder => 'VD: 12.50';

  @override
  String get shootingNotesPlaceholder => 'VD: Chụp khi thiếu sáng';

  @override
  String get processingNotesPlaceholder => 'VD: Hai khung hình bị xước';

  @override
  String get discardReasonPlaceholder => 'VD: Bị lọt sáng';

  @override
  String get negativeCodePlaceholder => 'VD: A-1024';

  @override
  String get labPlaceholder => 'Chọn phòng lab';

  @override
  String get datePlaceholder => 'Chọn ngày';

  @override
  String get filmStocks => 'Các loại phim';

  @override
  String get catalog => 'Danh mục';

  @override
  String get discontinued => 'Đã ngừng sản xuất';

  @override
  String get notSet => 'Chưa đặt';

  @override
  String cineFormat(String format) {
    return 'Phim điện ảnh: $format';
  }

  @override
  String filmType(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'colorNegative': 'Màu',
      'blackAndWhiteNegative': 'Đen trắng',
      'colorReversal': 'Slide',
      'blackAndWhiteReversal': 'Slide đen trắng',
      'other': 'Khác',
    });
    return '$_temp0';
  }

  @override
  String get searchStocks => 'Hãng, tên hoặc nhà sản xuất';

  @override
  String get noStocksFound => 'Không tìm thấy loại phim nào';

  @override
  String get manufacturer => 'Nhà sản xuất';

  @override
  String get originalStock => 'Phim gốc';

  @override
  String get filmTypeLabel => 'Loại phim';

  @override
  String get boxIso => 'ISO ghi trên hộp';

  @override
  String get stillFormats => 'Khổ phim ảnh tĩnh';

  @override
  String get motionFormats => 'Khổ phim điện ảnh';

  @override
  String get processRecommendations => 'Quy trình khuyến nghị';

  @override
  String get colorBalance => 'Cân bằng màu';

  @override
  String colorBalanceName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'daylight': 'Ánh sáng ban ngày',
      'tungsten': 'Đèn tungsten',
      'other': 'Không xác định',
    });
    return '$_temp0';
  }

  @override
  String get productionStatus => 'Tình trạng sản xuất';

  @override
  String productionStatusName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'inProduction': 'Đang sản xuất',
      'discontinued': 'Đã ngừng sản xuất',
      'other': 'Không rõ',
    });
    return '$_temp0';
  }

  @override
  String get description => 'Mô tả';

  @override
  String get productWebsite => 'Trang web sản phẩm';

  @override
  String get stockWasArchived => 'Loại phim này đã được lưu trữ.';

  @override
  String get youArchivedStock => 'Bạn đã lưu trữ loại phim này.';

  @override
  String get stocksOnWeb => 'Thêm và sửa loại phim trên web.';

  @override
  String get stockFailed => 'Không tải được loại phim này.';

  @override
  String get stockSource => 'Nguồn';

  @override
  String get addScan => 'Thêm lần scan';

  @override
  String get saveScan => 'Lưu thông tin scan';

  @override
  String get scanAdded => 'Đã thêm lần scan.';

  @override
  String get scannedBy => 'Người scan';

  @override
  String get scannerModel => 'Mẫu máy scan';

  @override
  String get scannerPlaceholder => 'Chọn máy scan';

  @override
  String get scannersFailed => 'Không tải được danh sách máy scan.';

  @override
  String get scanKeepsStatus =>
      'Thêm một lần scan không đánh dấu cuộn phim đã tráng.';

  @override
  String get scannerNotSaved =>
      'Máy scan đã chọn sẽ không được lưu với cách scan này.';

  @override
  String get atThisLab => 'Tại lab này';

  @override
  String get defaultAtLab => 'Mặc định tại lab này';

  @override
  String get scanNotesPlaceholder => 'VD: File TIFF độ phân giải cao';

  @override
  String get noStocks => 'Chưa có loại phim nào';

  @override
  String get noCatalogStocks => 'Danh mục chưa có loại phim nào';

  @override
  String get noOwnStocks => 'Bạn chưa có loại phim riêng';

  @override
  String get noArchivedStocks => 'Không có loại phim đã lưu trữ';

  @override
  String get addStocksOnWeb =>
      'Hãy thêm phim của bạn trên web để thấy nó ở đây.';

  @override
  String get catalogStocksLater =>
      'Các loại phim được thêm vào danh mục sẽ hiện ở đây.';

  @override
  String get archivedStocksLater => 'Các loại phim bạn lưu trữ sẽ hiện ở đây.';

  @override
  String get gear => 'Thiết bị';

  @override
  String get cameras => 'Máy ảnh';

  @override
  String get owned => 'Đang sở hữu';

  @override
  String get noCameras => 'Chưa có máy ảnh';

  @override
  String get addCamerasOnWeb => 'Thêm máy ảnh trên web.';

  @override
  String get favorite => 'Yêu thích';

  @override
  String get loadedBadge => 'Đang có phim';

  @override
  String get unknownMount => 'Ngàm không rõ';

  @override
  String mountNamed(String name) {
    return 'Ngàm $name';
  }

  @override
  String builtInLens(String focal, String aperture) {
    return 'Ống kính liền $focal $aperture';
  }

  @override
  String serialValue(String serial) {
    return 'Số sê-ri $serial';
  }

  @override
  String cameraSerial(String serial) {
    return 'Máy $serial';
  }

  @override
  String lensSerial(String serial) {
    return 'Ống kính $serial';
  }

  @override
  String shortIdValue(String id) {
    return 'ID $id';
  }

  @override
  String get noLenses => 'Chưa có ống kính';

  @override
  String get addLensesOnWeb => 'Thêm ống kính trên web.';

  @override
  String get searchGear => 'Hãng, mẫu, tên hoặc số sê-ri';

  @override
  String get noCamerasFound => 'Không tìm thấy máy ảnh';

  @override
  String get noLensesFound => 'Không tìm thấy ống kính';

  @override
  String get specifications => 'Thông số';

  @override
  String get brand => 'Hãng';

  @override
  String get model => 'Mẫu';

  @override
  String get nickname => 'Tên bạn đặt';

  @override
  String get serialNumber => 'Số sê-ri';

  @override
  String get cameraSerialNumber => 'Số sê-ri máy ảnh';

  @override
  String get lensSerialNumber => 'Số sê-ri ống kính';

  @override
  String get lensType => 'Loại ống kính';

  @override
  String get interchangeableLens => 'Ống kính rời';

  @override
  String get fixedLens => 'Ống kính liền';

  @override
  String get mount => 'Ngàm';

  @override
  String get builtInLensName => 'Tên ống kính liền';

  @override
  String get focalLength => 'Tiêu cự';

  @override
  String get maxAperture => 'Khẩu độ lớn nhất';

  @override
  String get apertureMarkings => 'Các mức khẩu độ';

  @override
  String get shutterSpeeds => 'Tốc độ màn trập';

  @override
  String get ownership => 'Sở hữu';

  @override
  String get status => 'Trạng thái';

  @override
  String get condition => 'Tình trạng';

  @override
  String conditionName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'mint': 'Như mới',
      'excellent': 'Rất tốt',
      'good': 'Tốt',
      'fair': 'Trung bình',
      'poor': 'Kém',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String get purchaseDate => 'Ngày mua';

  @override
  String get purchasePrice => 'Giá mua';

  @override
  String get gearOnWeb => 'Máy ảnh và ống kính được thêm và sửa trên web.';

  @override
  String get myGear => 'Đồ nghề của tôi';

  @override
  String get stocksHint => 'Danh mục và của bạn';

  @override
  String rollsStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Cuộn',
    );
    return '$_temp0';
  }

  @override
  String exposuresStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Kiểu',
    );
    return '$_temp0';
  }

  @override
  String camerasStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Máy ảnh',
    );
    return '$_temp0';
  }

  @override
  String cameraCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count máy ảnh',
    );
    return '$_temp0';
  }

  @override
  String get settings => 'Cài đặt';

  @override
  String get appearance => 'Giao diện';

  @override
  String get theme => 'Chủ đề';

  @override
  String get themeSystem => 'Theo hệ thống';

  @override
  String get themeLight => 'Sáng';

  @override
  String get themeDark => 'Tối';

  @override
  String get legal => 'Pháp lý';

  @override
  String get termsOfService => 'Điều khoản dịch vụ';

  @override
  String get privacyPolicy => 'Chính sách quyền riêng tư';

  @override
  String get linkFailed => 'Không mở được trang.';

  @override
  String get profile => 'Hồ sơ';

  @override
  String get account => 'Tài khoản';

  @override
  String get manageAccount => 'Quản lý tài khoản';

  @override
  String get about => 'Giới thiệu';

  @override
  String get helpAndFaq => 'Trợ giúp và câu hỏi thường gặp';

  @override
  String get version => 'Phiên bản';

  @override
  String get help => 'Trợ giúp';

  @override
  String get closeAccount => 'Đóng tài khoản';

  @override
  String get archiveHint =>
      'Lưu trữ giữ lại dữ liệu của bạn. Đăng nhập lại để khôi phục.';

  @override
  String get archiveAccount => 'Lưu trữ tài khoản';

  @override
  String get archiveTitle => 'Lưu trữ tài khoản?';

  @override
  String get archiveDescription =>
      'Bạn sẽ bị đăng xuất ở mọi nơi. Dữ liệu được giữ lại.';

  @override
  String get deleteHint => 'Xóa sẽ gỡ tài khoản và toàn bộ dữ liệu.';

  @override
  String get deleteAccount => 'Xóa tài khoản';

  @override
  String get deleteTitle => 'Xóa tài khoản?';

  @override
  String get deleteDescription => 'Không thể hoàn tác.';

  @override
  String get adminDeleteBlocked => 'Không thể xóa tài khoản quản trị.';

  @override
  String get googleOnly =>
      'Bạn đăng nhập bằng Google. Tạo mật khẩu để đăng nhập được cả bằng email.';

  @override
  String get currentPassword => 'Mật khẩu hiện tại';

  @override
  String get currentPasswordPlaceholder => 'Mật khẩu hiện tại của bạn';

  @override
  String get currentPasswordRequired => 'Nhập mật khẩu hiện tại.';

  @override
  String get newPassword => 'Mật khẩu mới';

  @override
  String get newPasswordPlaceholder => 'Ít nhất 8 ký tự';

  @override
  String get confirmPassword => 'Xác nhận mật khẩu mới';

  @override
  String get confirmPasswordPlaceholder => 'Nhập lại mật khẩu mới';

  @override
  String get passwordMin => 'Dùng ít nhất 8 ký tự.';

  @override
  String get passwordMax => 'Dùng tối đa 128 ký tự.';

  @override
  String get passwordsDiffer => 'Mật khẩu không khớp.';

  @override
  String get changePassword => 'Đổi mật khẩu';

  @override
  String get createPassword => 'Tạo mật khẩu';

  @override
  String get passwordChanged => 'Đã đổi mật khẩu.';

  @override
  String get passwordCreated => 'Đã tạo mật khẩu.';

  @override
  String get passwordLoadFailed =>
      'Không tải được phương thức đăng nhập. Cần có kết nối để quản lý tài khoản.';

  @override
  String get wrongPassword => 'Mật khẩu không đúng.';

  @override
  String get passwordAlreadySet => 'Tài khoản này đã có mật khẩu.';

  @override
  String get signInAgain => 'Đăng xuất, đăng nhập lại rồi xóa tài khoản.';

  @override
  String get accountArchived =>
      'Tài khoản đã được lưu trữ. Đăng nhập để khôi phục.';

  @override
  String get accountDeleted => 'Tài khoản của bạn đã bị xóa.';

  @override
  String pendingCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count thay đổi chưa gửi.',
    );
    return '$_temp0';
  }

  @override
  String get sendNow => 'Gửi ngay';

  @override
  String get notSent => 'Chưa gửi';

  @override
  String get savedOnPhone => 'Đã lưu trên điện thoại này. Chưa gửi.';

  @override
  String get changeNotConfirmed =>
      'Không xác nhận được thay đổi này. Thay đổi vẫn được giữ trên điện thoại này.';

  @override
  String get notSavedOnPhone =>
      'Không lưu được trên điện thoại này. Thông tin bạn nhập vẫn còn.';

  @override
  String get pendingUnreadable =>
      'Không đọc được các thay đổi đã lưu trên điện thoại này. Tệp được giữ lại và không thể lưu thay đổi mới.';

  @override
  String unsentLost(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count thay đổi chưa gửi sẽ bị mất.',
    );
    return '$_temp0';
  }

  @override
  String get unreadableLost =>
      'Các thay đổi đã lưu trên điện thoại này mà không đọc được sẽ bị mất.';

  @override
  String get signOutTitle => 'Đăng xuất?';

  @override
  String get otherAccountTitle => 'Thay đổi của tài khoản khác';

  @override
  String otherAccountUnsent(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other:
          'Điện thoại này đang giữ $count thay đổi chưa gửi của một tài khoản khác.',
    );
    return '$_temp0 Để giữ lại, hãy đăng xuất rồi đăng nhập vào tài khoản đó.';
  }

  @override
  String get discardOthers => 'Bỏ các thay đổi và tiếp tục';

  @override
  String get keepOthers => 'Giữ lại và đăng xuất';

  @override
  String get needsAttention => 'Cần xem lại';

  @override
  String get changeBadAnswer =>
      'Máy chủ phản hồi không đúng nên chưa rõ thay đổi đã được ghi nhận hay chưa. Ứng dụng sẽ tiếp tục thử gửi.';

  @override
  String get changeWasRefused =>
      'Máy chủ từ chối thay đổi này. Thay đổi vẫn được giữ trên điện thoại này.';

  @override
  String get changeHeld =>
      'Đã lưu trên điện thoại này nhưng đang bị giữ lại: một thay đổi trước đó của cuộn phim này cần xem lại.';

  @override
  String get changeUncertain =>
      'Không xác nhận được thay đổi này. Có thể thay đổi đã được ghi nhận. Hãy kiểm tra cuộn phim bên dưới.';

  @override
  String get changeInvalid => 'Máy chủ từ chối thông tin đã nhập.';

  @override
  String get changeRefused => 'Máy chủ từ chối thay đổi này.';

  @override
  String get changeHeldReason =>
      'Bị giữ lại vì một thay đổi trước đó của cuộn phim này chưa được ghi nhận.';

  @override
  String get undoChange => 'Hoàn tác thay đổi này';

  @override
  String get undoChangeTitle => 'Hoàn tác thay đổi này?';

  @override
  String get undoChangeBody =>
      'Thông tin đã nhập sẽ bị xóa khỏi điện thoại này và không được gửi đi.';

  @override
  String get undoAttempted =>
      'Thay đổi này đã được gửi hoặc đang được gửi nên không thể hoàn tác.';

  @override
  String get undoFailed =>
      'Không hoàn tác được thay đổi. Thay đổi vẫn được giữ trên điện thoại này.';

  @override
  String get discardChange => 'Bỏ thay đổi này';

  @override
  String get discardChangeTitle => 'Bỏ thay đổi này?';

  @override
  String get discardChangeBody =>
      'Thông tin đã nhập sẽ bị xóa khỏi điện thoại này. Cuộn phim giữ nguyên như trên máy chủ.';

  @override
  String get discardUncertain =>
      'Có thể thay đổi này đã được ghi nhận. Bỏ thay đổi không hoàn tác việc đó.';

  @override
  String get laterHeld => 'Những thay đổi sau đây sẽ bị giữ lại:';

  @override
  String get discardNeedsConnection =>
      'Hãy kết nối để kiểm tra cuộn phim trên máy chủ trước khi bỏ.';

  @override
  String get discardFailed =>
      'Không bỏ được thay đổi. Thay đổi vẫn được giữ trên điện thoại này.';

  @override
  String get shortIdPending => 'ID được cấp khi gửi';

  @override
  String get addUncertain =>
      'Không xác nhận được các cuộn phim này. Một số có thể đã được thêm. Hãy kiểm tra Cuộn phim trước khi thêm tiếp.';
}
