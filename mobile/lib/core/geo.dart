import 'dart:html' as html;
import 'package:latlong2/latlong.dart';

Future<LatLng?> detectLocation() async {
  try {
    final pos = await html.window.navigator.geolocation.getCurrentPosition(
      enableHighAccuracy: true,
      timeout: const Duration(seconds: 15),
      maximumAge: Duration.zero,
    );
    return LatLng(
      pos.coords!.latitude!.toDouble(),
      pos.coords!.longitude!.toDouble(),
    );
  } catch (_) {
    return null;
  }
}
