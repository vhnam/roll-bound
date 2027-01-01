// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get signIn => 'Sign in';

  @override
  String get language => 'Language';

  @override
  String get languageFailed =>
      'Couldn\'t save the language. Changing it needs a connection.';

  @override
  String get signOut => 'Sign out';

  @override
  String get webAccountHint =>
      'Create your account and reset your password on the web.';

  @override
  String get emailRequired => 'Enter your email.';

  @override
  String get passwordRequired => 'Enter your password.';

  @override
  String get wrongCredentials => 'The email or password is incorrect.';

  @override
  String get noConnection => 'Cannot reach Rollbound. Check your connection.';

  @override
  String get needsConnection =>
      'Nothing is saved on this phone yet. Connect to load your logbook.';

  @override
  String get connectionNeeded => 'This needs a connection.';

  @override
  String missingChoices(String names) {
    return 'Not saved on this phone: $names.';
  }

  @override
  String get labs => 'Labs';

  @override
  String get scanners => 'Scanners';

  @override
  String get signInNeedsConnection =>
      'Cannot reach Rollbound. Signing in needs a connection.';

  @override
  String get accountNeedsConnection =>
      'Cannot reach Rollbound. Managing the account needs a connection.';

  @override
  String savedCopy(String time) {
    return 'Saved copy, read $time.';
  }

  @override
  String get somethingWrong => 'Something went wrong. Try again.';

  @override
  String get retry => 'Retry';

  @override
  String get restored => 'Your archived account was restored.';

  @override
  String get continueWithGoogle => 'Continue with Google';

  @override
  String get googleFailed => 'Google sign-in failed. Try again.';

  @override
  String get usePassword =>
      'This email already has a password account. Sign in with your password.';

  @override
  String get rolls => 'Film rolls';

  @override
  String get searchRolls => 'Short ID, stock, camera or lab';

  @override
  String get clearSearch => 'Clear search';

  @override
  String get available => 'Available';

  @override
  String get allRolls => 'All';

  @override
  String get rollsFailed => 'Couldn\'t load film rolls.';

  @override
  String get noStock => 'No film in stock';

  @override
  String get noRollsFound => 'No rolls found';

  @override
  String get rollGone =>
      'This film roll was not found. It may have been deleted.';

  @override
  String get rollNeverAdded =>
      'This film roll was never added. Its add was removed from this phone.';

  @override
  String get expired => 'Expired';

  @override
  String get expiresSoon => 'Expires soon';

  @override
  String get digitized => 'Digitized';

  @override
  String get stockArchived => 'Stock archived';

  @override
  String get notRecorded => 'Not recorded';

  @override
  String get cleared => 'Cleared';

  @override
  String get cameraNotRecorded => 'Camera not recorded';

  @override
  String get labNotRecorded => 'Lab not recorded';

  @override
  String get selfDeveloped => 'Self-developed';

  @override
  String get selfScanned => 'Self';

  @override
  String get archived => 'Archived';

  @override
  String get filmStock => 'Film stock';

  @override
  String get exposureCapacity => 'Exposure capacity';

  @override
  String get shootingIso => 'Shooting ISO';

  @override
  String get developmentProcess => 'Development process';

  @override
  String get development => 'Development';

  @override
  String get developmentBy => 'Development by';

  @override
  String get submissionDate => 'Submission date';

  @override
  String get pushPull => 'Push/pull';

  @override
  String get negativeCode => 'Lab negative code';

  @override
  String get processingNotes => 'Processing notes';

  @override
  String get developedDate => 'Developed date';

  @override
  String get processingCost => 'Processing cost';

  @override
  String get scans => 'Scans';

  @override
  String get scan => 'Scan';

  @override
  String get method => 'Method';

  @override
  String get provider => 'Provider';

  @override
  String get scanner => 'Scanner';

  @override
  String get date => 'Date';

  @override
  String get cost => 'Cost';

  @override
  String get notes => 'Notes';

  @override
  String get purchase => 'Purchase, expiry and notes';

  @override
  String get dateReceived => 'Date received';

  @override
  String get source => 'Where you got it';

  @override
  String get price => 'Price per roll';

  @override
  String get expiry => 'Expiry';

  @override
  String get loading => 'Loading';

  @override
  String get camera => 'Camera';

  @override
  String get cameraMount => 'Recorded camera mount';

  @override
  String get lenses => 'Lenses';

  @override
  String get lensesOptional => 'Lenses (optional)';

  @override
  String get lensesFailed => 'Could not load your lenses.';

  @override
  String get noLensForMount => 'No lens with this mount.';

  @override
  String get showOtherMounts => 'Show lenses with other mounts';

  @override
  String get mountHelp =>
      'The same mount usually fits, but autofocus, metering, aperture control and rangefinder coupling can still differ.';

  @override
  String get sameMount => 'Same mount';

  @override
  String get lensMounts => 'Recorded lens mounts';

  @override
  String get cameraFormat => 'Recorded camera format';

  @override
  String get loadedDate => 'Loaded date';

  @override
  String get unloadedDate => 'Unloaded date';

  @override
  String get exposedFrames => 'Exposed frames';

  @override
  String get shootingNotes => 'Shooting notes';

  @override
  String rollStatus(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'inStock': 'In stock',
      'loaded': 'Loaded',
      'exposed': 'Exposed',
      'sentToLab': 'Sent to lab',
      'developed': 'Developed',
      'discarded': 'Discarded',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String formatName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'sheet': 'Sheet film',
      'perBack': 'Depends on the film back',
      'otherCode': 'Other',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String processName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'blackAndWhite': 'Black-and-white',
      'otherCode': 'Other',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String scanMethod(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'scanner': 'Scanner',
      'camera': 'Camera',
      'unknown': 'Unknown',
      'other': 'Other',
    });
    return '$_temp0';
  }

  @override
  String framesOf(int frames, int capacity) {
    return '$frames of $capacity';
  }

  @override
  String get roll => 'Roll';

  @override
  String get home => 'Home';

  @override
  String shootingIsoValue(String iso) {
    return 'ISO $iso';
  }

  @override
  String get shootingIsoNotRecorded => 'Shooting ISO not recorded';

  @override
  String get submissionDateNotRecorded => 'Submission date not recorded';

  @override
  String daysAtLab(int days) {
    String _temp0 = intl.Intl.pluralLogic(
      days,
      locale: localeName,
      other: '$days days',
      one: '$days day',
    );
    return '$_temp0 since submission';
  }

  @override
  String get completed => 'Completed';

  @override
  String get shootFirst => 'Shoot first';

  @override
  String expiringGroup(int count, String date) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count rolls',
      one: '$count roll',
    );
    return '$_temp0 · earliest expiry $date';
  }

  @override
  String get noCamera => 'Add a camera on the web before you can load film.';

  @override
  String get noRollsYet => 'No film rolls yet';

  @override
  String get loadRoll => 'Load roll';

  @override
  String get unloadRoll => 'Unload roll';

  @override
  String get saveLoading => 'Save loading';

  @override
  String get saveUnloading => 'Save unloading';

  @override
  String get rollLoaded => 'Roll loaded.';

  @override
  String get rollUnloaded => 'Roll unloaded.';

  @override
  String get chooseCamera => 'Choose a camera.';

  @override
  String get noCompatibleCamera =>
      'No camera takes this format. Add one on the web.';

  @override
  String get camerasFailed => 'Couldn\'t load your cameras.';

  @override
  String get previouslyOwned => 'Previously owned';

  @override
  String cameraHasLoaded(String title) {
    return 'Has $title loaded';
  }

  @override
  String backConfirmed(String format) {
    return 'I confirmed the camera back accepts $format film';
  }

  @override
  String get confirmBack =>
      'Confirm that the camera back matches the roll format.';

  @override
  String get clearDate => 'Clear date';

  @override
  String numberBetween(int min, int max) {
    return 'Enter a whole number from $min to $max.';
  }

  @override
  String get rollChanged =>
      'This roll changed elsewhere. Review it before trying again.';

  @override
  String get cameraInUse => 'This camera already has a roll loaded.';

  @override
  String get actionNotAllowed => 'This action is not available.';

  @override
  String get checkFields => 'The server refused this. Check the marked fields.';

  @override
  String get actionForbidden => 'Not saved. You are not allowed to do this.';

  @override
  String get actionRefused => 'Not saved. Something went wrong. Try again.';

  @override
  String get invalidValue => 'Check this value.';

  @override
  String get developedBeforeSubmitted =>
      'Enter a date on or after the submission date.';

  @override
  String get developedAfterScan => 'Enter a date on or before the scan dates.';

  @override
  String get scannedBeforeDeveloped =>
      'Enter a date on or after the developed date.';

  @override
  String get unloadedBeforeLoaded =>
      'Enter a date on or after the loaded date.';

  @override
  String get sendToLab => 'Send to lab';

  @override
  String get markDeveloped => 'Mark developed';

  @override
  String get saveAsSent => 'Save as sent';

  @override
  String get saveAsDeveloped => 'Save as developed';

  @override
  String get rollSentToLab => 'Roll sent to lab.';

  @override
  String get rollDeveloped => 'Roll marked developed.';

  @override
  String get lab => 'Lab';

  @override
  String get chooseLab => 'Choose a lab.';

  @override
  String get labsFailed => 'Couldn\'t load your labs.';

  @override
  String get mine => 'Mine';

  @override
  String get permanentlyClosed => 'Permanently closed';

  @override
  String labConfirmed(String processes, String pushPull) {
    return 'Confirmed here: $processes. Push/pull: $pushPull.';
  }

  @override
  String get developmentNotRecorded => 'development not recorded';

  @override
  String get notConfirmed => 'Not confirmed at this lab';

  @override
  String serviceAnswer(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'yes': 'yes',
      'no': 'no',
      'other': 'not recorded',
    });
    return '$_temp0';
  }

  @override
  String get currency => 'Currency';

  @override
  String get currencyHint => 'e.g. USD';

  @override
  String get costBoth => 'Enter both cost and currency, or leave both empty.';

  @override
  String get amountFormat => 'Enter a number such as 12.50.';

  @override
  String get currencyFormat => 'Enter a three-letter code, such as USD.';

  @override
  String get addRolls => 'Add rolls';

  @override
  String get format => 'Format';

  @override
  String get chooseStock => 'Choose a film stock.';

  @override
  String get chooseFormat => 'Choose a format.';

  @override
  String get stockHelp => 'Not listed? Add the film stock on the web.';

  @override
  String get stocksFailed => 'Couldn\'t load film stocks.';

  @override
  String get quantity => 'Quantity';

  @override
  String get fillWith => 'Fill with:';

  @override
  String get capacity120Help =>
      'The number of exposures depends on your camera or film back.';

  @override
  String get expiryYear => 'Expiry year';

  @override
  String get expiryMonth => 'Expiry month';

  @override
  String get expiryYearRequired => 'Enter an expiry year.';

  @override
  String get priceBoth => 'Enter both price and currency, or leave both empty.';

  @override
  String rollsAdded(int count, String title) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count rolls',
      one: '$count roll',
    );
    return '$_temp0 of $title added.';
  }

  @override
  String get alreadyAdded =>
      'Some of these rolls were already added. Check Film rolls before adding more.';

  @override
  String get leaveTitle => 'Leave without saving?';

  @override
  String get leaveLost => 'Your changes on this page will be lost.';

  @override
  String get leaveUnconfirmed =>
      'Your last save isn’t confirmed and may still take effect.';

  @override
  String get stay => 'Stay';

  @override
  String get leave => 'Leave';

  @override
  String get discardRoll => 'Discard roll';

  @override
  String get discardReason => 'Reason';

  @override
  String get enterReason => 'Enter a reason.';

  @override
  String get reasonTooLong =>
      'The notes and this reason together exceed 2,000 characters. Shorten the reason.';

  @override
  String get saveDiscard => 'Save discard';

  @override
  String get rollDiscarded => 'Roll discarded.';

  @override
  String get returnToStock => 'Return to stock';

  @override
  String get rollReturned => 'Roll returned to stock.';

  @override
  String get emailPlaceholder => 'e.g. hello@example.com';

  @override
  String get passwordPlaceholder => 'Your password';

  @override
  String get filmStockPlaceholder => 'Search film stocks';

  @override
  String get formatPlaceholder => 'Choose format…';

  @override
  String get quantityPlaceholder => 'e.g. 1';

  @override
  String get framesPlaceholder => 'e.g. 36';

  @override
  String get isoPlaceholder => 'e.g. 400';

  @override
  String get expiryYearPlaceholder => 'e.g. 2028';

  @override
  String get sourcePlaceholder => 'e.g. Camera store or gift';

  @override
  String get pricePlaceholder => 'e.g. 12.50';

  @override
  String get shootingNotesPlaceholder => 'e.g. Shot in low light';

  @override
  String get processingNotesPlaceholder => 'e.g. Scratches on two frames';

  @override
  String get discardReasonPlaceholder => 'e.g. Light leak';

  @override
  String get negativeCodePlaceholder => 'e.g. A-1024';

  @override
  String get labPlaceholder => 'Choose a lab';

  @override
  String get datePlaceholder => 'Choose a date';

  @override
  String get filmStocks => 'Film stocks';

  @override
  String get catalog => 'Catalog';

  @override
  String get discontinued => 'Discontinued';

  @override
  String get notSet => 'Not set';

  @override
  String cineFormat(String format) {
    return 'Cine: $format';
  }

  @override
  String filmType(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'colorNegative': 'Color',
      'blackAndWhiteNegative': 'B&W',
      'colorReversal': 'Slide',
      'blackAndWhiteReversal': 'B&W slide',
      'other': 'Other',
    });
    return '$_temp0';
  }

  @override
  String get searchStocks => 'Brand, name or manufacturer';

  @override
  String get noStocksFound => 'No film stocks found';

  @override
  String get manufacturer => 'Manufacturer';

  @override
  String get originalStock => 'Original film stock';

  @override
  String get filmTypeLabel => 'Film type';

  @override
  String get boxIso => 'Box ISO';

  @override
  String get stillFormats => 'Still formats';

  @override
  String get motionFormats => 'Motion-picture formats';

  @override
  String get processRecommendations => 'Process recommendations';

  @override
  String get colorBalance => 'Color balance';

  @override
  String colorBalanceName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'daylight': 'Daylight',
      'tungsten': 'Tungsten',
      'other': 'Unspecified',
    });
    return '$_temp0';
  }

  @override
  String get productionStatus => 'Production status';

  @override
  String productionStatusName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'inProduction': 'In production',
      'discontinued': 'Discontinued',
      'other': 'Unknown',
    });
    return '$_temp0';
  }

  @override
  String get description => 'Description';

  @override
  String get productWebsite => 'Product website';

  @override
  String get stockWasArchived => 'This film stock was archived.';

  @override
  String get youArchivedStock => 'You archived this film stock.';

  @override
  String get stocksOnWeb => 'Film stocks are added and edited on the web.';

  @override
  String get stockFailed => 'Couldn\'t load this film stock.';

  @override
  String get stockSource => 'Source';

  @override
  String get addScan => 'Add scan';

  @override
  String get saveScan => 'Save scan';

  @override
  String get scanAdded => 'Scan added.';

  @override
  String get scannedBy => 'Scanned by';

  @override
  String get scannerModel => 'Scanner model';

  @override
  String get scannerPlaceholder => 'Choose a scanner';

  @override
  String get scannersFailed => 'Couldn\'t load scanners.';

  @override
  String get scanKeepsStatus =>
      'Adding a scan does not mark this roll developed.';

  @override
  String get scannerNotSaved =>
      'The selected scanner will not be saved with this method.';

  @override
  String get atThisLab => 'At this lab';

  @override
  String get defaultAtLab => 'Default at this lab';

  @override
  String get scanNotesPlaceholder => 'e.g. High-resolution TIFF';

  @override
  String get noStocks => 'No film stocks yet';

  @override
  String get noCatalogStocks => 'No catalog stocks yet';

  @override
  String get noOwnStocks => 'No film stocks of your own';

  @override
  String get noArchivedStocks => 'No archived film stocks';

  @override
  String get addStocksOnWeb => 'Add your own on the web to see it here.';

  @override
  String get catalogStocksLater =>
      'Film stocks added to the catalog show up here.';

  @override
  String get archivedStocksLater => 'Stocks you archive show up here.';

  @override
  String get gear => 'Gear';

  @override
  String get cameras => 'Cameras';

  @override
  String get owned => 'Owned';

  @override
  String get noCameras => 'No cameras yet';

  @override
  String get addCamerasOnWeb => 'Add cameras on the web.';

  @override
  String get favorite => 'Favorite';

  @override
  String get loadedBadge => 'Loaded';

  @override
  String get unknownMount => 'Unknown mount';

  @override
  String mountNamed(String name) {
    return '$name mount';
  }

  @override
  String builtInLens(String focal, String aperture) {
    return 'Built-in $focal $aperture';
  }

  @override
  String serialValue(String serial) {
    return 'Serial $serial';
  }

  @override
  String cameraSerial(String serial) {
    return 'Camera $serial';
  }

  @override
  String lensSerial(String serial) {
    return 'Lens $serial';
  }

  @override
  String shortIdValue(String id) {
    return 'ID $id';
  }

  @override
  String get noLenses => 'No lenses yet';

  @override
  String get addLensesOnWeb => 'Add lenses on the web.';

  @override
  String get searchGear => 'Brand, model, name or serial';

  @override
  String get noCamerasFound => 'No cameras found';

  @override
  String get noLensesFound => 'No lenses found';

  @override
  String get specifications => 'Specifications';

  @override
  String get brand => 'Brand';

  @override
  String get model => 'Model';

  @override
  String get nickname => 'Your name for it';

  @override
  String get serialNumber => 'Serial number';

  @override
  String get cameraSerialNumber => 'Camera serial number';

  @override
  String get lensSerialNumber => 'Lens serial number';

  @override
  String get lensType => 'Lens type';

  @override
  String get interchangeableLens => 'Interchangeable lens';

  @override
  String get fixedLens => 'Built-in lens';

  @override
  String get mount => 'Mount';

  @override
  String get builtInLensName => 'Built-in lens name';

  @override
  String get focalLength => 'Focal length';

  @override
  String get maxAperture => 'Maximum aperture';

  @override
  String get apertureMarkings => 'Aperture markings';

  @override
  String get shutterSpeeds => 'Shutter speeds';

  @override
  String get ownership => 'Ownership';

  @override
  String get status => 'Status';

  @override
  String get condition => 'Condition';

  @override
  String conditionName(String code) {
    String _temp0 = intl.Intl.selectLogic(code, {
      'mint': 'Mint',
      'excellent': 'Excellent',
      'good': 'Good',
      'fair': 'Fair',
      'poor': 'Poor',
      'other': '$code',
    });
    return '$_temp0';
  }

  @override
  String get purchaseDate => 'Purchase date';

  @override
  String get purchasePrice => 'Purchase price';

  @override
  String get gearOnWeb => 'Cameras and lenses are added and edited on the web.';

  @override
  String get myGear => 'My gear';

  @override
  String get stocksHint => 'Catalog and yours';

  @override
  String rollsStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Rolls',
      one: 'Roll',
    );
    return '$_temp0';
  }

  @override
  String exposuresStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Exposures',
      one: 'Exposure',
    );
    return '$_temp0';
  }

  @override
  String camerasStat(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Cameras',
      one: 'Camera',
    );
    return '$_temp0';
  }

  @override
  String cameraCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count cameras',
      one: '$count camera',
    );
    return '$_temp0';
  }

  @override
  String get settings => 'Settings';

  @override
  String get appearance => 'Appearance';

  @override
  String get theme => 'Theme';

  @override
  String get themeSystem => 'System';

  @override
  String get themeLight => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get legal => 'Legal';

  @override
  String get termsOfService => 'Terms of Service';

  @override
  String get privacyPolicy => 'Privacy Policy';

  @override
  String get linkFailed => 'Couldn\'t open the page.';

  @override
  String get profile => 'Profile';

  @override
  String get account => 'Account';

  @override
  String get manageAccount => 'Manage account';

  @override
  String get about => 'About';

  @override
  String get helpAndFaq => 'Help & FAQ';

  @override
  String get version => 'Version';

  @override
  String get help => 'Help';

  @override
  String get closeAccount => 'Close account';

  @override
  String get archiveHint =>
      'Archiving keeps your data. Sign in again to restore it.';

  @override
  String get archiveAccount => 'Archive account';

  @override
  String get archiveTitle => 'Archive your account?';

  @override
  String get archiveDescription =>
      'You are signed out everywhere. Your data is kept.';

  @override
  String get deleteHint => 'Deleting removes your account and all its data.';

  @override
  String get deleteAccount => 'Delete account';

  @override
  String get deleteTitle => 'Delete your account?';

  @override
  String get deleteDescription => 'This cannot be undone.';

  @override
  String get adminDeleteBlocked => 'Administrator accounts can’t be deleted.';

  @override
  String get googleOnly =>
      'You sign in with Google. Create a password to also sign in with your email.';

  @override
  String get currentPassword => 'Current password';

  @override
  String get currentPasswordPlaceholder => 'Your current password';

  @override
  String get currentPasswordRequired => 'Enter your current password.';

  @override
  String get newPassword => 'New password';

  @override
  String get newPasswordPlaceholder => 'At least 8 characters';

  @override
  String get confirmPassword => 'Confirm new password';

  @override
  String get confirmPasswordPlaceholder => 'Repeat the new password';

  @override
  String get passwordMin => 'Use at least 8 characters.';

  @override
  String get passwordMax => 'Use at most 128 characters.';

  @override
  String get passwordsDiffer => 'Passwords do not match.';

  @override
  String get changePassword => 'Change password';

  @override
  String get createPassword => 'Create password';

  @override
  String get passwordChanged => 'Password changed.';

  @override
  String get passwordCreated => 'Password created.';

  @override
  String get passwordLoadFailed =>
      'Couldn\'t load your sign-in methods. Managing the account needs a connection.';

  @override
  String get wrongPassword => 'Your password is wrong.';

  @override
  String get passwordAlreadySet => 'This account already has a password.';

  @override
  String get signInAgain =>
      'Sign out, sign in again, then delete your account.';

  @override
  String get accountArchived =>
      'Your account is archived. Sign in to restore it.';

  @override
  String get accountDeleted => 'Your account was deleted.';

  @override
  String pendingCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count changes not yet sent.',
      one: '1 change not yet sent.',
    );
    return '$_temp0';
  }

  @override
  String get sendNow => 'Send now';

  @override
  String get notSent => 'Not sent';

  @override
  String get savedOnPhone => 'Saved on this phone. Not yet sent.';

  @override
  String get changeNotConfirmed =>
      'Couldn\'t confirm this change. It is kept on this phone.';

  @override
  String get notSavedOnPhone =>
      'Couldn\'t save on this phone. Your entries are kept.';

  @override
  String get pendingUnreadable =>
      'The changes saved on this phone cannot be read. The file is kept, and new changes cannot be saved.';

  @override
  String unsentLost(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count changes not yet sent will be lost.',
      one: '1 change not yet sent will be lost.',
    );
    return '$_temp0';
  }

  @override
  String get unreadableLost =>
      'The changes saved on this phone that cannot be read will be lost.';

  @override
  String get signOutTitle => 'Sign out?';

  @override
  String get otherAccountTitle => 'Changes of another account';

  @override
  String otherAccountUnsent(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other:
          'This phone keeps $count changes of another account that are not yet sent.',
      one: 'This phone keeps 1 change of another account that is not yet sent.',
    );
    return '$_temp0 To keep them, sign out and sign in to that account.';
  }

  @override
  String get discardOthers => 'Discard them and continue';

  @override
  String get keepOthers => 'Keep them and sign out';

  @override
  String get needsAttention => 'Needs attention';

  @override
  String get changeBadAnswer =>
      'The server did not answer properly, so this may or may not be recorded. The app keeps trying to send it.';

  @override
  String get changeWasRefused =>
      'The server refused this change. It is kept on this phone.';

  @override
  String get changeHeld =>
      'Saved on this phone, but held: an earlier change of this roll needs attention.';

  @override
  String get changeUncertain =>
      'This change could not be confirmed. It may already have been recorded. Check the roll below.';

  @override
  String get changeInvalid => 'The server refused what was entered.';

  @override
  String get changeRefused => 'The server refused this change.';

  @override
  String get changeHeldReason =>
      'Held because an earlier change of this roll was not recorded.';

  @override
  String get undoChange => 'Undo this change';

  @override
  String get undoChangeTitle => 'Undo this change?';

  @override
  String get undoChangeBody =>
      'What you entered will be removed from this phone and not sent.';

  @override
  String get undoAttempted =>
      'This change was sent, or is being sent, so it can\'t be undone.';

  @override
  String get undoFailed =>
      'Couldn\'t undo the change. It is still kept on this phone.';

  @override
  String get discardChange => 'Discard this change';

  @override
  String get discardChangeTitle => 'Discard this change?';

  @override
  String get discardChangeBody =>
      'What you entered will be removed from this phone. The roll stays as it is on the server.';

  @override
  String get discardUncertain =>
      'This change may already have been recorded. Discarding it does not undo that.';

  @override
  String get laterHeld => 'These later changes will be held:';

  @override
  String get discardNeedsConnection =>
      'Connect to check the roll on the server before discarding.';

  @override
  String get discardFailed =>
      'Couldn\'t discard the change. It is still kept on this phone.';

  @override
  String get shortIdPending => 'ID assigned when sent';

  @override
  String get addUncertain =>
      'These rolls could not be confirmed. Some may already have been added. Check Film rolls before adding more.';
}
