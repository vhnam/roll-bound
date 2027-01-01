import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_vi.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('vi'),
  ];

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'Sign in'**
  String get signIn;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @languageFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t save the language. Changing it needs a connection.'**
  String get languageFailed;

  /// No description provided for @signOut.
  ///
  /// In en, this message translates to:
  /// **'Sign out'**
  String get signOut;

  /// No description provided for @webAccountHint.
  ///
  /// In en, this message translates to:
  /// **'Create your account and reset your password on the web.'**
  String get webAccountHint;

  /// No description provided for @emailRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your email.'**
  String get emailRequired;

  /// No description provided for @passwordRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your password.'**
  String get passwordRequired;

  /// No description provided for @wrongCredentials.
  ///
  /// In en, this message translates to:
  /// **'The email or password is incorrect.'**
  String get wrongCredentials;

  /// No description provided for @noConnection.
  ///
  /// In en, this message translates to:
  /// **'Cannot reach Rollbound. Check your connection.'**
  String get noConnection;

  /// No description provided for @needsConnection.
  ///
  /// In en, this message translates to:
  /// **'Nothing is saved on this phone yet. Connect to load your logbook.'**
  String get needsConnection;

  /// No description provided for @connectionNeeded.
  ///
  /// In en, this message translates to:
  /// **'This needs a connection.'**
  String get connectionNeeded;

  /// No description provided for @missingChoices.
  ///
  /// In en, this message translates to:
  /// **'Not saved on this phone: {names}.'**
  String missingChoices(String names);

  /// No description provided for @labs.
  ///
  /// In en, this message translates to:
  /// **'Labs'**
  String get labs;

  /// No description provided for @scanners.
  ///
  /// In en, this message translates to:
  /// **'Scanners'**
  String get scanners;

  /// No description provided for @signInNeedsConnection.
  ///
  /// In en, this message translates to:
  /// **'Cannot reach Rollbound. Signing in needs a connection.'**
  String get signInNeedsConnection;

  /// No description provided for @accountNeedsConnection.
  ///
  /// In en, this message translates to:
  /// **'Cannot reach Rollbound. Managing the account needs a connection.'**
  String get accountNeedsConnection;

  /// No description provided for @savedCopy.
  ///
  /// In en, this message translates to:
  /// **'Saved copy, read {time}.'**
  String savedCopy(String time);

  /// No description provided for @somethingWrong.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Try again.'**
  String get somethingWrong;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get retry;

  /// No description provided for @restored.
  ///
  /// In en, this message translates to:
  /// **'Your archived account was restored.'**
  String get restored;

  /// No description provided for @continueWithGoogle.
  ///
  /// In en, this message translates to:
  /// **'Continue with Google'**
  String get continueWithGoogle;

  /// No description provided for @googleFailed.
  ///
  /// In en, this message translates to:
  /// **'Google sign-in failed. Try again.'**
  String get googleFailed;

  /// No description provided for @usePassword.
  ///
  /// In en, this message translates to:
  /// **'This email already has a password account. Sign in with your password.'**
  String get usePassword;

  /// No description provided for @rolls.
  ///
  /// In en, this message translates to:
  /// **'Film rolls'**
  String get rolls;

  /// No description provided for @searchRolls.
  ///
  /// In en, this message translates to:
  /// **'Short ID, stock, camera or lab'**
  String get searchRolls;

  /// No description provided for @clearSearch.
  ///
  /// In en, this message translates to:
  /// **'Clear search'**
  String get clearSearch;

  /// No description provided for @available.
  ///
  /// In en, this message translates to:
  /// **'Available'**
  String get available;

  /// No description provided for @allRolls.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get allRolls;

  /// No description provided for @rollsFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load film rolls.'**
  String get rollsFailed;

  /// No description provided for @noStock.
  ///
  /// In en, this message translates to:
  /// **'No film in stock'**
  String get noStock;

  /// No description provided for @noRollsFound.
  ///
  /// In en, this message translates to:
  /// **'No rolls found'**
  String get noRollsFound;

  /// No description provided for @rollGone.
  ///
  /// In en, this message translates to:
  /// **'This film roll was not found. It may have been deleted.'**
  String get rollGone;

  /// No description provided for @rollNeverAdded.
  ///
  /// In en, this message translates to:
  /// **'This film roll was never added. Its add was removed from this phone.'**
  String get rollNeverAdded;

  /// No description provided for @expired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get expired;

  /// No description provided for @expiresSoon.
  ///
  /// In en, this message translates to:
  /// **'Expires soon'**
  String get expiresSoon;

  /// No description provided for @digitized.
  ///
  /// In en, this message translates to:
  /// **'Digitized'**
  String get digitized;

  /// No description provided for @stockArchived.
  ///
  /// In en, this message translates to:
  /// **'Stock archived'**
  String get stockArchived;

  /// No description provided for @notRecorded.
  ///
  /// In en, this message translates to:
  /// **'Not recorded'**
  String get notRecorded;

  /// No description provided for @cleared.
  ///
  /// In en, this message translates to:
  /// **'Cleared'**
  String get cleared;

  /// No description provided for @cameraNotRecorded.
  ///
  /// In en, this message translates to:
  /// **'Camera not recorded'**
  String get cameraNotRecorded;

  /// No description provided for @labNotRecorded.
  ///
  /// In en, this message translates to:
  /// **'Lab not recorded'**
  String get labNotRecorded;

  /// No description provided for @selfDeveloped.
  ///
  /// In en, this message translates to:
  /// **'Self-developed'**
  String get selfDeveloped;

  /// No description provided for @selfScanned.
  ///
  /// In en, this message translates to:
  /// **'Self'**
  String get selfScanned;

  /// No description provided for @archived.
  ///
  /// In en, this message translates to:
  /// **'Archived'**
  String get archived;

  /// No description provided for @filmStock.
  ///
  /// In en, this message translates to:
  /// **'Film stock'**
  String get filmStock;

  /// No description provided for @exposureCapacity.
  ///
  /// In en, this message translates to:
  /// **'Exposure capacity'**
  String get exposureCapacity;

  /// No description provided for @shootingIso.
  ///
  /// In en, this message translates to:
  /// **'Shooting ISO'**
  String get shootingIso;

  /// No description provided for @developmentProcess.
  ///
  /// In en, this message translates to:
  /// **'Development process'**
  String get developmentProcess;

  /// No description provided for @development.
  ///
  /// In en, this message translates to:
  /// **'Development'**
  String get development;

  /// No description provided for @developmentBy.
  ///
  /// In en, this message translates to:
  /// **'Development by'**
  String get developmentBy;

  /// No description provided for @submissionDate.
  ///
  /// In en, this message translates to:
  /// **'Submission date'**
  String get submissionDate;

  /// No description provided for @pushPull.
  ///
  /// In en, this message translates to:
  /// **'Push/pull'**
  String get pushPull;

  /// No description provided for @negativeCode.
  ///
  /// In en, this message translates to:
  /// **'Lab negative code'**
  String get negativeCode;

  /// No description provided for @processingNotes.
  ///
  /// In en, this message translates to:
  /// **'Processing notes'**
  String get processingNotes;

  /// No description provided for @developedDate.
  ///
  /// In en, this message translates to:
  /// **'Developed date'**
  String get developedDate;

  /// No description provided for @processingCost.
  ///
  /// In en, this message translates to:
  /// **'Processing cost'**
  String get processingCost;

  /// No description provided for @scans.
  ///
  /// In en, this message translates to:
  /// **'Scans'**
  String get scans;

  /// No description provided for @scan.
  ///
  /// In en, this message translates to:
  /// **'Scan'**
  String get scan;

  /// No description provided for @method.
  ///
  /// In en, this message translates to:
  /// **'Method'**
  String get method;

  /// No description provided for @provider.
  ///
  /// In en, this message translates to:
  /// **'Provider'**
  String get provider;

  /// No description provided for @scanner.
  ///
  /// In en, this message translates to:
  /// **'Scanner'**
  String get scanner;

  /// No description provided for @date.
  ///
  /// In en, this message translates to:
  /// **'Date'**
  String get date;

  /// No description provided for @cost.
  ///
  /// In en, this message translates to:
  /// **'Cost'**
  String get cost;

  /// No description provided for @notes.
  ///
  /// In en, this message translates to:
  /// **'Notes'**
  String get notes;

  /// No description provided for @purchase.
  ///
  /// In en, this message translates to:
  /// **'Purchase, expiry and notes'**
  String get purchase;

  /// No description provided for @dateReceived.
  ///
  /// In en, this message translates to:
  /// **'Date received'**
  String get dateReceived;

  /// No description provided for @source.
  ///
  /// In en, this message translates to:
  /// **'Where you got it'**
  String get source;

  /// No description provided for @price.
  ///
  /// In en, this message translates to:
  /// **'Price per roll'**
  String get price;

  /// No description provided for @expiry.
  ///
  /// In en, this message translates to:
  /// **'Expiry'**
  String get expiry;

  /// No description provided for @loading.
  ///
  /// In en, this message translates to:
  /// **'Loading'**
  String get loading;

  /// No description provided for @camera.
  ///
  /// In en, this message translates to:
  /// **'Camera'**
  String get camera;

  /// No description provided for @cameraMount.
  ///
  /// In en, this message translates to:
  /// **'Recorded camera mount'**
  String get cameraMount;

  /// No description provided for @lenses.
  ///
  /// In en, this message translates to:
  /// **'Lenses'**
  String get lenses;

  /// No description provided for @lensesOptional.
  ///
  /// In en, this message translates to:
  /// **'Lenses (optional)'**
  String get lensesOptional;

  /// No description provided for @lensesFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load your lenses.'**
  String get lensesFailed;

  /// No description provided for @noLensForMount.
  ///
  /// In en, this message translates to:
  /// **'No lens with this mount.'**
  String get noLensForMount;

  /// No description provided for @showOtherMounts.
  ///
  /// In en, this message translates to:
  /// **'Show lenses with other mounts'**
  String get showOtherMounts;

  /// No description provided for @mountHelp.
  ///
  /// In en, this message translates to:
  /// **'The same mount usually fits, but autofocus, metering, aperture control and rangefinder coupling can still differ.'**
  String get mountHelp;

  /// No description provided for @sameMount.
  ///
  /// In en, this message translates to:
  /// **'Same mount'**
  String get sameMount;

  /// No description provided for @lensMounts.
  ///
  /// In en, this message translates to:
  /// **'Recorded lens mounts'**
  String get lensMounts;

  /// No description provided for @cameraFormat.
  ///
  /// In en, this message translates to:
  /// **'Recorded camera format'**
  String get cameraFormat;

  /// No description provided for @loadedDate.
  ///
  /// In en, this message translates to:
  /// **'Loaded date'**
  String get loadedDate;

  /// No description provided for @unloadedDate.
  ///
  /// In en, this message translates to:
  /// **'Unloaded date'**
  String get unloadedDate;

  /// No description provided for @exposedFrames.
  ///
  /// In en, this message translates to:
  /// **'Exposed frames'**
  String get exposedFrames;

  /// No description provided for @shootingNotes.
  ///
  /// In en, this message translates to:
  /// **'Shooting notes'**
  String get shootingNotes;

  /// No description provided for @rollStatus.
  ///
  /// In en, this message translates to:
  /// **'{code, select, inStock{In stock} loaded{Loaded} exposed{Exposed} sentToLab{Sent to lab} developed{Developed} discarded{Discarded} other{{code}}}'**
  String rollStatus(String code);

  /// No description provided for @formatName.
  ///
  /// In en, this message translates to:
  /// **'{code, select, sheet{Sheet film} perBack{Depends on the film back} otherCode{Other} other{{code}}}'**
  String formatName(String code);

  /// No description provided for @processName.
  ///
  /// In en, this message translates to:
  /// **'{code, select, blackAndWhite{Black-and-white} otherCode{Other} other{{code}}}'**
  String processName(String code);

  /// No description provided for @scanMethod.
  ///
  /// In en, this message translates to:
  /// **'{code, select, scanner{Scanner} camera{Camera} unknown{Unknown} other{Other}}'**
  String scanMethod(String code);

  /// No description provided for @framesOf.
  ///
  /// In en, this message translates to:
  /// **'{frames} of {capacity}'**
  String framesOf(int frames, int capacity);

  /// No description provided for @roll.
  ///
  /// In en, this message translates to:
  /// **'Roll'**
  String get roll;

  /// No description provided for @home.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get home;

  /// No description provided for @shootingIsoValue.
  ///
  /// In en, this message translates to:
  /// **'ISO {iso}'**
  String shootingIsoValue(String iso);

  /// No description provided for @shootingIsoNotRecorded.
  ///
  /// In en, this message translates to:
  /// **'Shooting ISO not recorded'**
  String get shootingIsoNotRecorded;

  /// No description provided for @submissionDateNotRecorded.
  ///
  /// In en, this message translates to:
  /// **'Submission date not recorded'**
  String get submissionDateNotRecorded;

  /// No description provided for @daysAtLab.
  ///
  /// In en, this message translates to:
  /// **'{days, plural, one {{days} day} other {{days} days}} since submission'**
  String daysAtLab(int days);

  /// No description provided for @completed.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get completed;

  /// No description provided for @shootFirst.
  ///
  /// In en, this message translates to:
  /// **'Shoot first'**
  String get shootFirst;

  /// No description provided for @expiringGroup.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {{count} roll} other {{count} rolls}} · earliest expiry {date}'**
  String expiringGroup(int count, String date);

  /// No description provided for @noCamera.
  ///
  /// In en, this message translates to:
  /// **'Add a camera on the web before you can load film.'**
  String get noCamera;

  /// No description provided for @noRollsYet.
  ///
  /// In en, this message translates to:
  /// **'No film rolls yet'**
  String get noRollsYet;

  /// No description provided for @loadRoll.
  ///
  /// In en, this message translates to:
  /// **'Load roll'**
  String get loadRoll;

  /// No description provided for @unloadRoll.
  ///
  /// In en, this message translates to:
  /// **'Unload roll'**
  String get unloadRoll;

  /// No description provided for @saveLoading.
  ///
  /// In en, this message translates to:
  /// **'Save loading'**
  String get saveLoading;

  /// No description provided for @saveUnloading.
  ///
  /// In en, this message translates to:
  /// **'Save unloading'**
  String get saveUnloading;

  /// No description provided for @rollLoaded.
  ///
  /// In en, this message translates to:
  /// **'Roll loaded.'**
  String get rollLoaded;

  /// No description provided for @rollUnloaded.
  ///
  /// In en, this message translates to:
  /// **'Roll unloaded.'**
  String get rollUnloaded;

  /// No description provided for @chooseCamera.
  ///
  /// In en, this message translates to:
  /// **'Choose a camera.'**
  String get chooseCamera;

  /// No description provided for @noCompatibleCamera.
  ///
  /// In en, this message translates to:
  /// **'No camera takes this format. Add one on the web.'**
  String get noCompatibleCamera;

  /// No description provided for @camerasFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load your cameras.'**
  String get camerasFailed;

  /// No description provided for @previouslyOwned.
  ///
  /// In en, this message translates to:
  /// **'Previously owned'**
  String get previouslyOwned;

  /// No description provided for @cameraHasLoaded.
  ///
  /// In en, this message translates to:
  /// **'Has {title} loaded'**
  String cameraHasLoaded(String title);

  /// No description provided for @backConfirmed.
  ///
  /// In en, this message translates to:
  /// **'I confirmed the camera back accepts {format} film'**
  String backConfirmed(String format);

  /// No description provided for @confirmBack.
  ///
  /// In en, this message translates to:
  /// **'Confirm that the camera back matches the roll format.'**
  String get confirmBack;

  /// No description provided for @clearDate.
  ///
  /// In en, this message translates to:
  /// **'Clear date'**
  String get clearDate;

  /// No description provided for @numberBetween.
  ///
  /// In en, this message translates to:
  /// **'Enter a whole number from {min} to {max}.'**
  String numberBetween(int min, int max);

  /// No description provided for @rollChanged.
  ///
  /// In en, this message translates to:
  /// **'This roll changed elsewhere. Review it before trying again.'**
  String get rollChanged;

  /// No description provided for @cameraInUse.
  ///
  /// In en, this message translates to:
  /// **'This camera already has a roll loaded.'**
  String get cameraInUse;

  /// No description provided for @actionNotAllowed.
  ///
  /// In en, this message translates to:
  /// **'This action is not available.'**
  String get actionNotAllowed;

  /// No description provided for @checkFields.
  ///
  /// In en, this message translates to:
  /// **'The server refused this. Check the marked fields.'**
  String get checkFields;

  /// No description provided for @actionForbidden.
  ///
  /// In en, this message translates to:
  /// **'Not saved. You are not allowed to do this.'**
  String get actionForbidden;

  /// No description provided for @actionRefused.
  ///
  /// In en, this message translates to:
  /// **'Not saved. Something went wrong. Try again.'**
  String get actionRefused;

  /// No description provided for @invalidValue.
  ///
  /// In en, this message translates to:
  /// **'Check this value.'**
  String get invalidValue;

  /// No description provided for @developedBeforeSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Enter a date on or after the submission date.'**
  String get developedBeforeSubmitted;

  /// No description provided for @developedAfterScan.
  ///
  /// In en, this message translates to:
  /// **'Enter a date on or before the scan dates.'**
  String get developedAfterScan;

  /// No description provided for @scannedBeforeDeveloped.
  ///
  /// In en, this message translates to:
  /// **'Enter a date on or after the developed date.'**
  String get scannedBeforeDeveloped;

  /// No description provided for @unloadedBeforeLoaded.
  ///
  /// In en, this message translates to:
  /// **'Enter a date on or after the loaded date.'**
  String get unloadedBeforeLoaded;

  /// No description provided for @sendToLab.
  ///
  /// In en, this message translates to:
  /// **'Send to lab'**
  String get sendToLab;

  /// No description provided for @markDeveloped.
  ///
  /// In en, this message translates to:
  /// **'Mark developed'**
  String get markDeveloped;

  /// No description provided for @saveAsSent.
  ///
  /// In en, this message translates to:
  /// **'Save as sent'**
  String get saveAsSent;

  /// No description provided for @saveAsDeveloped.
  ///
  /// In en, this message translates to:
  /// **'Save as developed'**
  String get saveAsDeveloped;

  /// No description provided for @rollSentToLab.
  ///
  /// In en, this message translates to:
  /// **'Roll sent to lab.'**
  String get rollSentToLab;

  /// No description provided for @rollDeveloped.
  ///
  /// In en, this message translates to:
  /// **'Roll marked developed.'**
  String get rollDeveloped;

  /// No description provided for @lab.
  ///
  /// In en, this message translates to:
  /// **'Lab'**
  String get lab;

  /// No description provided for @chooseLab.
  ///
  /// In en, this message translates to:
  /// **'Choose a lab.'**
  String get chooseLab;

  /// No description provided for @labsFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load your labs.'**
  String get labsFailed;

  /// No description provided for @mine.
  ///
  /// In en, this message translates to:
  /// **'Mine'**
  String get mine;

  /// No description provided for @permanentlyClosed.
  ///
  /// In en, this message translates to:
  /// **'Permanently closed'**
  String get permanentlyClosed;

  /// No description provided for @labConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Confirmed here: {processes}. Push/pull: {pushPull}.'**
  String labConfirmed(String processes, String pushPull);

  /// No description provided for @developmentNotRecorded.
  ///
  /// In en, this message translates to:
  /// **'development not recorded'**
  String get developmentNotRecorded;

  /// No description provided for @notConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Not confirmed at this lab'**
  String get notConfirmed;

  /// No description provided for @serviceAnswer.
  ///
  /// In en, this message translates to:
  /// **'{code, select, yes{yes} no{no} other{not recorded}}'**
  String serviceAnswer(String code);

  /// No description provided for @currency.
  ///
  /// In en, this message translates to:
  /// **'Currency'**
  String get currency;

  /// No description provided for @currencyHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. USD'**
  String get currencyHint;

  /// No description provided for @costBoth.
  ///
  /// In en, this message translates to:
  /// **'Enter both cost and currency, or leave both empty.'**
  String get costBoth;

  /// No description provided for @amountFormat.
  ///
  /// In en, this message translates to:
  /// **'Enter a number such as 12.50.'**
  String get amountFormat;

  /// No description provided for @currencyFormat.
  ///
  /// In en, this message translates to:
  /// **'Enter a three-letter code, such as USD.'**
  String get currencyFormat;

  /// No description provided for @addRolls.
  ///
  /// In en, this message translates to:
  /// **'Add rolls'**
  String get addRolls;

  /// No description provided for @format.
  ///
  /// In en, this message translates to:
  /// **'Format'**
  String get format;

  /// No description provided for @chooseStock.
  ///
  /// In en, this message translates to:
  /// **'Choose a film stock.'**
  String get chooseStock;

  /// No description provided for @chooseFormat.
  ///
  /// In en, this message translates to:
  /// **'Choose a format.'**
  String get chooseFormat;

  /// No description provided for @stockHelp.
  ///
  /// In en, this message translates to:
  /// **'Not listed? Add the film stock on the web.'**
  String get stockHelp;

  /// No description provided for @stocksFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load film stocks.'**
  String get stocksFailed;

  /// No description provided for @quantity.
  ///
  /// In en, this message translates to:
  /// **'Quantity'**
  String get quantity;

  /// No description provided for @fillWith.
  ///
  /// In en, this message translates to:
  /// **'Fill with:'**
  String get fillWith;

  /// No description provided for @capacity120Help.
  ///
  /// In en, this message translates to:
  /// **'The number of exposures depends on your camera or film back.'**
  String get capacity120Help;

  /// No description provided for @expiryYear.
  ///
  /// In en, this message translates to:
  /// **'Expiry year'**
  String get expiryYear;

  /// No description provided for @expiryMonth.
  ///
  /// In en, this message translates to:
  /// **'Expiry month'**
  String get expiryMonth;

  /// No description provided for @expiryYearRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter an expiry year.'**
  String get expiryYearRequired;

  /// No description provided for @priceBoth.
  ///
  /// In en, this message translates to:
  /// **'Enter both price and currency, or leave both empty.'**
  String get priceBoth;

  /// No description provided for @rollsAdded.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {{count} roll} other {{count} rolls}} of {title} added.'**
  String rollsAdded(int count, String title);

  /// No description provided for @alreadyAdded.
  ///
  /// In en, this message translates to:
  /// **'Some of these rolls were already added. Check Film rolls before adding more.'**
  String get alreadyAdded;

  /// No description provided for @leaveTitle.
  ///
  /// In en, this message translates to:
  /// **'Leave without saving?'**
  String get leaveTitle;

  /// No description provided for @leaveLost.
  ///
  /// In en, this message translates to:
  /// **'Your changes on this page will be lost.'**
  String get leaveLost;

  /// No description provided for @leaveUnconfirmed.
  ///
  /// In en, this message translates to:
  /// **'Your last save isn’t confirmed and may still take effect.'**
  String get leaveUnconfirmed;

  /// No description provided for @stay.
  ///
  /// In en, this message translates to:
  /// **'Stay'**
  String get stay;

  /// No description provided for @leave.
  ///
  /// In en, this message translates to:
  /// **'Leave'**
  String get leave;

  /// No description provided for @discardRoll.
  ///
  /// In en, this message translates to:
  /// **'Discard roll'**
  String get discardRoll;

  /// No description provided for @discardReason.
  ///
  /// In en, this message translates to:
  /// **'Reason'**
  String get discardReason;

  /// No description provided for @enterReason.
  ///
  /// In en, this message translates to:
  /// **'Enter a reason.'**
  String get enterReason;

  /// No description provided for @reasonTooLong.
  ///
  /// In en, this message translates to:
  /// **'The notes and this reason together exceed 2,000 characters. Shorten the reason.'**
  String get reasonTooLong;

  /// No description provided for @saveDiscard.
  ///
  /// In en, this message translates to:
  /// **'Save discard'**
  String get saveDiscard;

  /// No description provided for @rollDiscarded.
  ///
  /// In en, this message translates to:
  /// **'Roll discarded.'**
  String get rollDiscarded;

  /// No description provided for @returnToStock.
  ///
  /// In en, this message translates to:
  /// **'Return to stock'**
  String get returnToStock;

  /// No description provided for @rollReturned.
  ///
  /// In en, this message translates to:
  /// **'Roll returned to stock.'**
  String get rollReturned;

  /// No description provided for @emailPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. hello@example.com'**
  String get emailPlaceholder;

  /// No description provided for @passwordPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Your password'**
  String get passwordPlaceholder;

  /// No description provided for @filmStockPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Search film stocks'**
  String get filmStockPlaceholder;

  /// No description provided for @formatPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Choose format…'**
  String get formatPlaceholder;

  /// No description provided for @quantityPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. 1'**
  String get quantityPlaceholder;

  /// No description provided for @framesPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. 36'**
  String get framesPlaceholder;

  /// No description provided for @isoPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. 400'**
  String get isoPlaceholder;

  /// No description provided for @expiryYearPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. 2028'**
  String get expiryYearPlaceholder;

  /// No description provided for @sourcePlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. Camera store or gift'**
  String get sourcePlaceholder;

  /// No description provided for @pricePlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. 12.50'**
  String get pricePlaceholder;

  /// No description provided for @shootingNotesPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. Shot in low light'**
  String get shootingNotesPlaceholder;

  /// No description provided for @processingNotesPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. Scratches on two frames'**
  String get processingNotesPlaceholder;

  /// No description provided for @discardReasonPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. Light leak'**
  String get discardReasonPlaceholder;

  /// No description provided for @negativeCodePlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. A-1024'**
  String get negativeCodePlaceholder;

  /// No description provided for @labPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Choose a lab'**
  String get labPlaceholder;

  /// No description provided for @datePlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Choose a date'**
  String get datePlaceholder;

  /// No description provided for @filmStocks.
  ///
  /// In en, this message translates to:
  /// **'Film stocks'**
  String get filmStocks;

  /// No description provided for @catalog.
  ///
  /// In en, this message translates to:
  /// **'Catalog'**
  String get catalog;

  /// No description provided for @discontinued.
  ///
  /// In en, this message translates to:
  /// **'Discontinued'**
  String get discontinued;

  /// No description provided for @notSet.
  ///
  /// In en, this message translates to:
  /// **'Not set'**
  String get notSet;

  /// No description provided for @cineFormat.
  ///
  /// In en, this message translates to:
  /// **'Cine: {format}'**
  String cineFormat(String format);

  /// No description provided for @filmType.
  ///
  /// In en, this message translates to:
  /// **'{code, select, colorNegative{Color} blackAndWhiteNegative{B&W} colorReversal{Slide} blackAndWhiteReversal{B&W slide} other{Other}}'**
  String filmType(String code);

  /// No description provided for @searchStocks.
  ///
  /// In en, this message translates to:
  /// **'Brand, name or manufacturer'**
  String get searchStocks;

  /// No description provided for @noStocksFound.
  ///
  /// In en, this message translates to:
  /// **'No film stocks found'**
  String get noStocksFound;

  /// No description provided for @manufacturer.
  ///
  /// In en, this message translates to:
  /// **'Manufacturer'**
  String get manufacturer;

  /// No description provided for @originalStock.
  ///
  /// In en, this message translates to:
  /// **'Original film stock'**
  String get originalStock;

  /// No description provided for @filmTypeLabel.
  ///
  /// In en, this message translates to:
  /// **'Film type'**
  String get filmTypeLabel;

  /// No description provided for @boxIso.
  ///
  /// In en, this message translates to:
  /// **'Box ISO'**
  String get boxIso;

  /// No description provided for @stillFormats.
  ///
  /// In en, this message translates to:
  /// **'Still formats'**
  String get stillFormats;

  /// No description provided for @motionFormats.
  ///
  /// In en, this message translates to:
  /// **'Motion-picture formats'**
  String get motionFormats;

  /// No description provided for @processRecommendations.
  ///
  /// In en, this message translates to:
  /// **'Process recommendations'**
  String get processRecommendations;

  /// No description provided for @colorBalance.
  ///
  /// In en, this message translates to:
  /// **'Color balance'**
  String get colorBalance;

  /// No description provided for @colorBalanceName.
  ///
  /// In en, this message translates to:
  /// **'{code, select, daylight{Daylight} tungsten{Tungsten} other{Unspecified}}'**
  String colorBalanceName(String code);

  /// No description provided for @productionStatus.
  ///
  /// In en, this message translates to:
  /// **'Production status'**
  String get productionStatus;

  /// No description provided for @productionStatusName.
  ///
  /// In en, this message translates to:
  /// **'{code, select, inProduction{In production} discontinued{Discontinued} other{Unknown}}'**
  String productionStatusName(String code);

  /// No description provided for @description.
  ///
  /// In en, this message translates to:
  /// **'Description'**
  String get description;

  /// No description provided for @productWebsite.
  ///
  /// In en, this message translates to:
  /// **'Product website'**
  String get productWebsite;

  /// No description provided for @stockWasArchived.
  ///
  /// In en, this message translates to:
  /// **'This film stock was archived.'**
  String get stockWasArchived;

  /// No description provided for @youArchivedStock.
  ///
  /// In en, this message translates to:
  /// **'You archived this film stock.'**
  String get youArchivedStock;

  /// No description provided for @stocksOnWeb.
  ///
  /// In en, this message translates to:
  /// **'Film stocks are added and edited on the web.'**
  String get stocksOnWeb;

  /// No description provided for @stockFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load this film stock.'**
  String get stockFailed;

  /// No description provided for @stockSource.
  ///
  /// In en, this message translates to:
  /// **'Source'**
  String get stockSource;

  /// No description provided for @addScan.
  ///
  /// In en, this message translates to:
  /// **'Add scan'**
  String get addScan;

  /// No description provided for @saveScan.
  ///
  /// In en, this message translates to:
  /// **'Save scan'**
  String get saveScan;

  /// No description provided for @scanAdded.
  ///
  /// In en, this message translates to:
  /// **'Scan added.'**
  String get scanAdded;

  /// No description provided for @scannedBy.
  ///
  /// In en, this message translates to:
  /// **'Scanned by'**
  String get scannedBy;

  /// No description provided for @scannerModel.
  ///
  /// In en, this message translates to:
  /// **'Scanner model'**
  String get scannerModel;

  /// No description provided for @scannerPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Choose a scanner'**
  String get scannerPlaceholder;

  /// No description provided for @scannersFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load scanners.'**
  String get scannersFailed;

  /// No description provided for @scanKeepsStatus.
  ///
  /// In en, this message translates to:
  /// **'Adding a scan does not mark this roll developed.'**
  String get scanKeepsStatus;

  /// No description provided for @scannerNotSaved.
  ///
  /// In en, this message translates to:
  /// **'The selected scanner will not be saved with this method.'**
  String get scannerNotSaved;

  /// No description provided for @atThisLab.
  ///
  /// In en, this message translates to:
  /// **'At this lab'**
  String get atThisLab;

  /// No description provided for @defaultAtLab.
  ///
  /// In en, this message translates to:
  /// **'Default at this lab'**
  String get defaultAtLab;

  /// No description provided for @scanNotesPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'e.g. High-resolution TIFF'**
  String get scanNotesPlaceholder;

  /// No description provided for @noStocks.
  ///
  /// In en, this message translates to:
  /// **'No film stocks yet'**
  String get noStocks;

  /// No description provided for @noCatalogStocks.
  ///
  /// In en, this message translates to:
  /// **'No catalog stocks yet'**
  String get noCatalogStocks;

  /// No description provided for @noOwnStocks.
  ///
  /// In en, this message translates to:
  /// **'No film stocks of your own'**
  String get noOwnStocks;

  /// No description provided for @noArchivedStocks.
  ///
  /// In en, this message translates to:
  /// **'No archived film stocks'**
  String get noArchivedStocks;

  /// No description provided for @addStocksOnWeb.
  ///
  /// In en, this message translates to:
  /// **'Add your own on the web to see it here.'**
  String get addStocksOnWeb;

  /// No description provided for @catalogStocksLater.
  ///
  /// In en, this message translates to:
  /// **'Film stocks added to the catalog show up here.'**
  String get catalogStocksLater;

  /// No description provided for @archivedStocksLater.
  ///
  /// In en, this message translates to:
  /// **'Stocks you archive show up here.'**
  String get archivedStocksLater;

  /// No description provided for @gear.
  ///
  /// In en, this message translates to:
  /// **'Gear'**
  String get gear;

  /// No description provided for @cameras.
  ///
  /// In en, this message translates to:
  /// **'Cameras'**
  String get cameras;

  /// No description provided for @owned.
  ///
  /// In en, this message translates to:
  /// **'Owned'**
  String get owned;

  /// No description provided for @noCameras.
  ///
  /// In en, this message translates to:
  /// **'No cameras yet'**
  String get noCameras;

  /// No description provided for @addCamerasOnWeb.
  ///
  /// In en, this message translates to:
  /// **'Add cameras on the web.'**
  String get addCamerasOnWeb;

  /// No description provided for @favorite.
  ///
  /// In en, this message translates to:
  /// **'Favorite'**
  String get favorite;

  /// No description provided for @loadedBadge.
  ///
  /// In en, this message translates to:
  /// **'Loaded'**
  String get loadedBadge;

  /// No description provided for @unknownMount.
  ///
  /// In en, this message translates to:
  /// **'Unknown mount'**
  String get unknownMount;

  /// No description provided for @mountNamed.
  ///
  /// In en, this message translates to:
  /// **'{name} mount'**
  String mountNamed(String name);

  /// No description provided for @builtInLens.
  ///
  /// In en, this message translates to:
  /// **'Built-in {focal} {aperture}'**
  String builtInLens(String focal, String aperture);

  /// No description provided for @serialValue.
  ///
  /// In en, this message translates to:
  /// **'Serial {serial}'**
  String serialValue(String serial);

  /// No description provided for @cameraSerial.
  ///
  /// In en, this message translates to:
  /// **'Camera {serial}'**
  String cameraSerial(String serial);

  /// No description provided for @lensSerial.
  ///
  /// In en, this message translates to:
  /// **'Lens {serial}'**
  String lensSerial(String serial);

  /// No description provided for @shortIdValue.
  ///
  /// In en, this message translates to:
  /// **'ID {id}'**
  String shortIdValue(String id);

  /// No description provided for @noLenses.
  ///
  /// In en, this message translates to:
  /// **'No lenses yet'**
  String get noLenses;

  /// No description provided for @addLensesOnWeb.
  ///
  /// In en, this message translates to:
  /// **'Add lenses on the web.'**
  String get addLensesOnWeb;

  /// No description provided for @searchGear.
  ///
  /// In en, this message translates to:
  /// **'Brand, model, name or serial'**
  String get searchGear;

  /// No description provided for @noCamerasFound.
  ///
  /// In en, this message translates to:
  /// **'No cameras found'**
  String get noCamerasFound;

  /// No description provided for @noLensesFound.
  ///
  /// In en, this message translates to:
  /// **'No lenses found'**
  String get noLensesFound;

  /// No description provided for @specifications.
  ///
  /// In en, this message translates to:
  /// **'Specifications'**
  String get specifications;

  /// No description provided for @brand.
  ///
  /// In en, this message translates to:
  /// **'Brand'**
  String get brand;

  /// No description provided for @model.
  ///
  /// In en, this message translates to:
  /// **'Model'**
  String get model;

  /// No description provided for @nickname.
  ///
  /// In en, this message translates to:
  /// **'Your name for it'**
  String get nickname;

  /// No description provided for @serialNumber.
  ///
  /// In en, this message translates to:
  /// **'Serial number'**
  String get serialNumber;

  /// No description provided for @cameraSerialNumber.
  ///
  /// In en, this message translates to:
  /// **'Camera serial number'**
  String get cameraSerialNumber;

  /// No description provided for @lensSerialNumber.
  ///
  /// In en, this message translates to:
  /// **'Lens serial number'**
  String get lensSerialNumber;

  /// No description provided for @lensType.
  ///
  /// In en, this message translates to:
  /// **'Lens type'**
  String get lensType;

  /// No description provided for @interchangeableLens.
  ///
  /// In en, this message translates to:
  /// **'Interchangeable lens'**
  String get interchangeableLens;

  /// No description provided for @fixedLens.
  ///
  /// In en, this message translates to:
  /// **'Built-in lens'**
  String get fixedLens;

  /// No description provided for @mount.
  ///
  /// In en, this message translates to:
  /// **'Mount'**
  String get mount;

  /// No description provided for @builtInLensName.
  ///
  /// In en, this message translates to:
  /// **'Built-in lens name'**
  String get builtInLensName;

  /// No description provided for @focalLength.
  ///
  /// In en, this message translates to:
  /// **'Focal length'**
  String get focalLength;

  /// No description provided for @maxAperture.
  ///
  /// In en, this message translates to:
  /// **'Maximum aperture'**
  String get maxAperture;

  /// No description provided for @apertureMarkings.
  ///
  /// In en, this message translates to:
  /// **'Aperture markings'**
  String get apertureMarkings;

  /// No description provided for @shutterSpeeds.
  ///
  /// In en, this message translates to:
  /// **'Shutter speeds'**
  String get shutterSpeeds;

  /// No description provided for @ownership.
  ///
  /// In en, this message translates to:
  /// **'Ownership'**
  String get ownership;

  /// No description provided for @status.
  ///
  /// In en, this message translates to:
  /// **'Status'**
  String get status;

  /// No description provided for @condition.
  ///
  /// In en, this message translates to:
  /// **'Condition'**
  String get condition;

  /// No description provided for @conditionName.
  ///
  /// In en, this message translates to:
  /// **'{code, select, mint{Mint} excellent{Excellent} good{Good} fair{Fair} poor{Poor} other{{code}}}'**
  String conditionName(String code);

  /// No description provided for @purchaseDate.
  ///
  /// In en, this message translates to:
  /// **'Purchase date'**
  String get purchaseDate;

  /// No description provided for @purchasePrice.
  ///
  /// In en, this message translates to:
  /// **'Purchase price'**
  String get purchasePrice;

  /// No description provided for @gearOnWeb.
  ///
  /// In en, this message translates to:
  /// **'Cameras and lenses are added and edited on the web.'**
  String get gearOnWeb;

  /// No description provided for @myGear.
  ///
  /// In en, this message translates to:
  /// **'My gear'**
  String get myGear;

  /// No description provided for @stocksHint.
  ///
  /// In en, this message translates to:
  /// **'Catalog and yours'**
  String get stocksHint;

  /// No description provided for @rollsStat.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {Roll} other {Rolls}}'**
  String rollsStat(int count);

  /// No description provided for @exposuresStat.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {Exposure} other {Exposures}}'**
  String exposuresStat(int count);

  /// No description provided for @camerasStat.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {Camera} other {Cameras}}'**
  String camerasStat(int count);

  /// No description provided for @cameraCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one {{count} camera} other {{count} cameras}}'**
  String cameraCount(int count);

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @appearance.
  ///
  /// In en, this message translates to:
  /// **'Appearance'**
  String get appearance;

  /// No description provided for @theme.
  ///
  /// In en, this message translates to:
  /// **'Theme'**
  String get theme;

  /// No description provided for @themeSystem.
  ///
  /// In en, this message translates to:
  /// **'System'**
  String get themeSystem;

  /// No description provided for @themeLight.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get themeLight;

  /// No description provided for @themeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get themeDark;

  /// No description provided for @legal.
  ///
  /// In en, this message translates to:
  /// **'Legal'**
  String get legal;

  /// No description provided for @termsOfService.
  ///
  /// In en, this message translates to:
  /// **'Terms of Service'**
  String get termsOfService;

  /// No description provided for @privacyPolicy.
  ///
  /// In en, this message translates to:
  /// **'Privacy Policy'**
  String get privacyPolicy;

  /// No description provided for @linkFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t open the page.'**
  String get linkFailed;

  /// No description provided for @profile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get profile;

  /// No description provided for @account.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get account;

  /// No description provided for @manageAccount.
  ///
  /// In en, this message translates to:
  /// **'Manage account'**
  String get manageAccount;

  /// No description provided for @about.
  ///
  /// In en, this message translates to:
  /// **'About'**
  String get about;

  /// No description provided for @helpAndFaq.
  ///
  /// In en, this message translates to:
  /// **'Help & FAQ'**
  String get helpAndFaq;

  /// No description provided for @version.
  ///
  /// In en, this message translates to:
  /// **'Version'**
  String get version;

  /// No description provided for @help.
  ///
  /// In en, this message translates to:
  /// **'Help'**
  String get help;

  /// No description provided for @closeAccount.
  ///
  /// In en, this message translates to:
  /// **'Close account'**
  String get closeAccount;

  /// No description provided for @archiveHint.
  ///
  /// In en, this message translates to:
  /// **'Archiving keeps your data. Sign in again to restore it.'**
  String get archiveHint;

  /// No description provided for @archiveAccount.
  ///
  /// In en, this message translates to:
  /// **'Archive account'**
  String get archiveAccount;

  /// No description provided for @archiveTitle.
  ///
  /// In en, this message translates to:
  /// **'Archive your account?'**
  String get archiveTitle;

  /// No description provided for @archiveDescription.
  ///
  /// In en, this message translates to:
  /// **'You are signed out everywhere. Your data is kept.'**
  String get archiveDescription;

  /// No description provided for @deleteHint.
  ///
  /// In en, this message translates to:
  /// **'Deleting removes your account and all its data.'**
  String get deleteHint;

  /// No description provided for @deleteAccount.
  ///
  /// In en, this message translates to:
  /// **'Delete account'**
  String get deleteAccount;

  /// No description provided for @deleteTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete your account?'**
  String get deleteTitle;

  /// No description provided for @deleteDescription.
  ///
  /// In en, this message translates to:
  /// **'This cannot be undone.'**
  String get deleteDescription;

  /// No description provided for @adminDeleteBlocked.
  ///
  /// In en, this message translates to:
  /// **'Administrator accounts can’t be deleted.'**
  String get adminDeleteBlocked;

  /// No description provided for @googleOnly.
  ///
  /// In en, this message translates to:
  /// **'You sign in with Google. Create a password to also sign in with your email.'**
  String get googleOnly;

  /// No description provided for @currentPassword.
  ///
  /// In en, this message translates to:
  /// **'Current password'**
  String get currentPassword;

  /// No description provided for @currentPasswordPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Your current password'**
  String get currentPasswordPlaceholder;

  /// No description provided for @currentPasswordRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your current password.'**
  String get currentPasswordRequired;

  /// No description provided for @newPassword.
  ///
  /// In en, this message translates to:
  /// **'New password'**
  String get newPassword;

  /// No description provided for @newPasswordPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'At least 8 characters'**
  String get newPasswordPlaceholder;

  /// No description provided for @confirmPassword.
  ///
  /// In en, this message translates to:
  /// **'Confirm new password'**
  String get confirmPassword;

  /// No description provided for @confirmPasswordPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Repeat the new password'**
  String get confirmPasswordPlaceholder;

  /// No description provided for @passwordMin.
  ///
  /// In en, this message translates to:
  /// **'Use at least 8 characters.'**
  String get passwordMin;

  /// No description provided for @passwordMax.
  ///
  /// In en, this message translates to:
  /// **'Use at most 128 characters.'**
  String get passwordMax;

  /// No description provided for @passwordsDiffer.
  ///
  /// In en, this message translates to:
  /// **'Passwords do not match.'**
  String get passwordsDiffer;

  /// No description provided for @changePassword.
  ///
  /// In en, this message translates to:
  /// **'Change password'**
  String get changePassword;

  /// No description provided for @createPassword.
  ///
  /// In en, this message translates to:
  /// **'Create password'**
  String get createPassword;

  /// No description provided for @passwordChanged.
  ///
  /// In en, this message translates to:
  /// **'Password changed.'**
  String get passwordChanged;

  /// No description provided for @passwordCreated.
  ///
  /// In en, this message translates to:
  /// **'Password created.'**
  String get passwordCreated;

  /// No description provided for @passwordLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load your sign-in methods. Managing the account needs a connection.'**
  String get passwordLoadFailed;

  /// No description provided for @wrongPassword.
  ///
  /// In en, this message translates to:
  /// **'Your password is wrong.'**
  String get wrongPassword;

  /// No description provided for @passwordAlreadySet.
  ///
  /// In en, this message translates to:
  /// **'This account already has a password.'**
  String get passwordAlreadySet;

  /// No description provided for @signInAgain.
  ///
  /// In en, this message translates to:
  /// **'Sign out, sign in again, then delete your account.'**
  String get signInAgain;

  /// No description provided for @accountArchived.
  ///
  /// In en, this message translates to:
  /// **'Your account is archived. Sign in to restore it.'**
  String get accountArchived;

  /// No description provided for @accountDeleted.
  ///
  /// In en, this message translates to:
  /// **'Your account was deleted.'**
  String get accountDeleted;

  /// No description provided for @pendingCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one{1 change not yet sent.} other{{count} changes not yet sent.}}'**
  String pendingCount(int count);

  /// No description provided for @sendNow.
  ///
  /// In en, this message translates to:
  /// **'Send now'**
  String get sendNow;

  /// No description provided for @notSent.
  ///
  /// In en, this message translates to:
  /// **'Not sent'**
  String get notSent;

  /// No description provided for @savedOnPhone.
  ///
  /// In en, this message translates to:
  /// **'Saved on this phone. Not yet sent.'**
  String get savedOnPhone;

  /// No description provided for @changeNotConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t confirm this change. It is kept on this phone.'**
  String get changeNotConfirmed;

  /// No description provided for @notSavedOnPhone.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t save on this phone. Your entries are kept.'**
  String get notSavedOnPhone;

  /// No description provided for @pendingUnreadable.
  ///
  /// In en, this message translates to:
  /// **'The changes saved on this phone cannot be read. The file is kept, and new changes cannot be saved.'**
  String get pendingUnreadable;

  /// No description provided for @unsentLost.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one{1 change not yet sent will be lost.} other{{count} changes not yet sent will be lost.}}'**
  String unsentLost(int count);

  /// No description provided for @unreadableLost.
  ///
  /// In en, this message translates to:
  /// **'The changes saved on this phone that cannot be read will be lost.'**
  String get unreadableLost;

  /// No description provided for @signOutTitle.
  ///
  /// In en, this message translates to:
  /// **'Sign out?'**
  String get signOutTitle;

  /// No description provided for @otherAccountTitle.
  ///
  /// In en, this message translates to:
  /// **'Changes of another account'**
  String get otherAccountTitle;

  /// No description provided for @otherAccountUnsent.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, one{This phone keeps 1 change of another account that is not yet sent.} other{This phone keeps {count} changes of another account that are not yet sent.}} To keep them, sign out and sign in to that account.'**
  String otherAccountUnsent(int count);

  /// No description provided for @discardOthers.
  ///
  /// In en, this message translates to:
  /// **'Discard them and continue'**
  String get discardOthers;

  /// No description provided for @keepOthers.
  ///
  /// In en, this message translates to:
  /// **'Keep them and sign out'**
  String get keepOthers;

  /// No description provided for @needsAttention.
  ///
  /// In en, this message translates to:
  /// **'Needs attention'**
  String get needsAttention;

  /// No description provided for @changeBadAnswer.
  ///
  /// In en, this message translates to:
  /// **'The server did not answer properly, so this may or may not be recorded. The app keeps trying to send it.'**
  String get changeBadAnswer;

  /// No description provided for @changeWasRefused.
  ///
  /// In en, this message translates to:
  /// **'The server refused this change. It is kept on this phone.'**
  String get changeWasRefused;

  /// No description provided for @changeHeld.
  ///
  /// In en, this message translates to:
  /// **'Saved on this phone, but held: an earlier change of this roll needs attention.'**
  String get changeHeld;

  /// No description provided for @changeUncertain.
  ///
  /// In en, this message translates to:
  /// **'This change could not be confirmed. It may already have been recorded. Check the roll below.'**
  String get changeUncertain;

  /// No description provided for @changeInvalid.
  ///
  /// In en, this message translates to:
  /// **'The server refused what was entered.'**
  String get changeInvalid;

  /// No description provided for @changeRefused.
  ///
  /// In en, this message translates to:
  /// **'The server refused this change.'**
  String get changeRefused;

  /// No description provided for @changeHeldReason.
  ///
  /// In en, this message translates to:
  /// **'Held because an earlier change of this roll was not recorded.'**
  String get changeHeldReason;

  /// No description provided for @undoChange.
  ///
  /// In en, this message translates to:
  /// **'Undo this change'**
  String get undoChange;

  /// No description provided for @undoChangeTitle.
  ///
  /// In en, this message translates to:
  /// **'Undo this change?'**
  String get undoChangeTitle;

  /// No description provided for @undoChangeBody.
  ///
  /// In en, this message translates to:
  /// **'What you entered will be removed from this phone and not sent.'**
  String get undoChangeBody;

  /// No description provided for @undoAttempted.
  ///
  /// In en, this message translates to:
  /// **'This change was sent, or is being sent, so it can\'t be undone.'**
  String get undoAttempted;

  /// No description provided for @undoFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t undo the change. It is still kept on this phone.'**
  String get undoFailed;

  /// No description provided for @discardChange.
  ///
  /// In en, this message translates to:
  /// **'Discard this change'**
  String get discardChange;

  /// No description provided for @discardChangeTitle.
  ///
  /// In en, this message translates to:
  /// **'Discard this change?'**
  String get discardChangeTitle;

  /// No description provided for @discardChangeBody.
  ///
  /// In en, this message translates to:
  /// **'What you entered will be removed from this phone. The roll stays as it is on the server.'**
  String get discardChangeBody;

  /// No description provided for @discardUncertain.
  ///
  /// In en, this message translates to:
  /// **'This change may already have been recorded. Discarding it does not undo that.'**
  String get discardUncertain;

  /// No description provided for @laterHeld.
  ///
  /// In en, this message translates to:
  /// **'These later changes will be held:'**
  String get laterHeld;

  /// No description provided for @discardNeedsConnection.
  ///
  /// In en, this message translates to:
  /// **'Connect to check the roll on the server before discarding.'**
  String get discardNeedsConnection;

  /// No description provided for @discardFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t discard the change. It is still kept on this phone.'**
  String get discardFailed;

  /// No description provided for @shortIdPending.
  ///
  /// In en, this message translates to:
  /// **'ID assigned when sent'**
  String get shortIdPending;

  /// No description provided for @addUncertain.
  ///
  /// In en, this message translates to:
  /// **'These rolls could not be confirmed. Some may already have been added. Check Film rolls before adding more.'**
  String get addUncertain;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'vi'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'vi':
      return AppLocalizationsVi();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
