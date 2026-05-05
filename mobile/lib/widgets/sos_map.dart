import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

const _osmUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

class SosMap extends StatelessWidget {
  final LatLng center;
  final double height;
  final void Function(LatLng)? onTap;
  final LatLng? myLocation;

  const SosMap({
    super.key,
    required this.center,
    this.height = 220,
    this.onTap,
    this.myLocation,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: FlutterMap(
          options: MapOptions(
            initialCenter: center,
            initialZoom: 16,
            onTap: onTap != null ? (_, p) => onTap!(p) : null,
          ),
          children: [
            TileLayer(
              urlTemplate: _osmUrl,
              userAgentPackageName: 'mn.edu.sos_mobile',
            ),
            MarkerLayer(
              markers: [
                Marker(
                  point: center,
                  child: const Icon(Icons.location_on,
                      color: Colors.red, size: 40),
                ),
                if (myLocation != null)
                  Marker(
                    point: myLocation!,
                    width: 44,
                    height: 52,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 7, vertical: 3),
                          decoration: BoxDecoration(
                            color: Colors.blue,
                            borderRadius: BorderRadius.circular(8),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.blue.withValues(alpha: 0.4),
                                blurRadius: 4,
                                spreadRadius: 1,
                              ),
                            ],
                          ),
                          child: const Text('Та',
                              style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold)),
                        ),
                        const SizedBox(height: 2),
                        Container(
                          width: 14,
                          height: 14,
                          decoration: BoxDecoration(
                            color: Colors.blue,
                            shape: BoxShape.circle,
                            border:
                                Border.all(color: Colors.white, width: 2.5),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
