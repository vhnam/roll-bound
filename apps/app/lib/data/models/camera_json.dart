// The field the app reads of `cameraSchema`, in packages/contracts.

bool isOwnedCameraFromJson(Map<String, dynamic> json) =>
    json['ownership'] == 'owned';
