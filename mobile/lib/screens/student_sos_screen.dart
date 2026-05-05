import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import '../core/api.dart';
import '../core/geo.dart';
import '../core/session.dart';
import '../widgets/sos_map.dart';

enum SosState { idle, pending, responding, resolved }

class StudentSosTab extends StatefulWidget {
  final Session session;
  const StudentSosTab({super.key, required this.session});

  @override
  State<StudentSosTab> createState() => _StudentSosTabState();
}

class _StudentSosTabState extends State<StudentSosTab> {
  LatLng? _location;
  bool _locating = true;
  String? _floor;
  final _msgCtrl = TextEditingController(text: 'Тусламж хэрэгтэй байна!');
  String _errorMsg = '';
  SosState _sosState = SosState.idle;
  String? _activeSosId;
  Timer? _pollTimer;
  final _floors = ['1', '2', '3', '4', '5', 'Подвал'];

  @override
  void initState() {
    super.initState();
    _autoDetect();
  }

  Future<void> _autoDetect() async {
    setState(() => _locating = true);
    final loc = await detectLocation();
    if (mounted) {
      setState(() {
        if (loc != null) _location = loc;
        _locating = false;
      });
    }
  }

  Future<void> _sendSos() async {
    if (_location == null) return;
    setState(() => _errorMsg = '');
    try {
      final body = <String, dynamic>{
        'lat': _location!.latitude,
        'lng': _location!.longitude,
        'message': _msgCtrl.text,
        if (_floor != null) 'floor': _floor,
      };
      final res = await Api.post('/sos/trigger', body,
          token: widget.session.token);
      if (res.statusCode == 201 || res.statusCode == 200) {
        final data = jsonDecode(res.body);
        _activeSosId = data['request']?['id'];
        setState(() => _sosState = SosState.pending);
        _startPolling();
      } else {
        setState(() => _errorMsg = 'Алдаа: ${res.statusCode}');
      }
    } catch (e) {
      setState(() => _errorMsg = 'Холболтын алдаа: $e');
    }
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer =
        Timer.periodic(const Duration(seconds: 5), (_) => _pollSosStatus());
  }

  Future<void> _pollSosStatus() async {
    if (_activeSosId == null || !mounted) return;
    try {
      final res = await Api.get('/sos/history', token: widget.session.token);
      if (res.statusCode == 200 && mounted) {
        final list = jsonDecode(res.body) as List;
        final sos = list.cast<Map<String, dynamic>>().firstWhere(
              (s) => s['id'] == _activeSosId,
              orElse: () => {},
            );
        if (sos.isEmpty) return;
        final status = sos['status'] as String;
        if (status == 'RESPONDING' && _sosState == SosState.pending) {
          setState(() => _sosState = SosState.responding);
        } else if (status == 'RESOLVED' || status == 'CANCELLED') {
          _pollTimer?.cancel();
          setState(() => _sosState = SosState.resolved);
          Future.delayed(const Duration(seconds: 4), () {
            if (mounted) {
              setState(() {
                _sosState = SosState.idle;
                _activeSosId = null;
              });
            }
          });
        }
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _msgCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_location == null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircularProgressIndicator(),
            const SizedBox(height: 20),
            const Text('Байршил тодорхойлж байна...',
                style: TextStyle(fontSize: 15)),
            const SizedBox(height: 8),
            const Text('Browser-т байршил зөвшөөрнө үү',
                style: TextStyle(fontSize: 12, color: Colors.grey)),
            const SizedBox(height: 24),
            TextButton.icon(
              onPressed: _locating ? null : _autoDetect,
              icon: const Icon(Icons.refresh),
              label: const Text('Дахин оролдох'),
            ),
          ],
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Card(
            clipBehavior: Clip.antiAlias,
            elevation: 2,
            child: Column(
              children: [
                Stack(
                  children: [
                    SosMap(center: _location!, height: 270),
                    Positioned(
                      top: 10,
                      right: 10,
                      child: FloatingActionButton.small(
                        heroTag: 'locate',
                        onPressed: _locating ? null : _autoDetect,
                        tooltip: 'Байршил шинэчлэх',
                        backgroundColor: Colors.white,
                        child: _locating
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(strokeWidth: 2))
                            : const Icon(Icons.my_location, color: Colors.blue),
                      ),
                    ),
                  ],
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(
                      vertical: 8, horizontal: 12),
                  child: Row(
                    children: [
                      const Icon(Icons.gps_fixed, size: 14, color: Colors.blue),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          '${_location!.latitude.toStringAsFixed(6)}, '
                          '${_location!.longitude.toStringAsFixed(6)}',
                          style: const TextStyle(
                              fontSize: 12, color: Colors.grey),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _floor,
            decoration: const InputDecoration(
              labelText: 'Давхар',
              prefixIcon: Icon(Icons.stairs),
              border: OutlineInputBorder(),
            ),
            items: [
              const DropdownMenuItem(value: null, child: Text('— Сонгох —')),
              ..._floors.map(
                  (f) => DropdownMenuItem(value: f, child: Text('$f давхар'))),
            ],
            onChanged: (v) => setState(() => _floor = v),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _msgCtrl,
            decoration: const InputDecoration(
              labelText: 'Мэдэгдэл',
              prefixIcon: Icon(Icons.message_outlined),
              border: OutlineInputBorder(),
            ),
            maxLines: 2,
          ),
          const SizedBox(height: 20),
          _buildSosButton(),
          if (_errorMsg.isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.red.shade200),
              ),
              child: Row(children: [
                Icon(Icons.error_outline, color: Colors.red.shade700),
                const SizedBox(width: 8),
                Expanded(
                    child: Text(_errorMsg,
                        style: TextStyle(color: Colors.red.shade700))),
              ]),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSosButton() {
    switch (_sosState) {
      case SosState.idle:
        return SizedBox(
          height: 60,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: Colors.red,
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _sendSos,
            icon: const Icon(Icons.emergency_share, size: 28),
            label: const Text('SOS ИЛГЭЭХ',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          ),
        );
      case SosState.pending:
        return Container(
          height: 60,
          decoration: BoxDecoration(
            color: Colors.orange.shade600,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                      strokeWidth: 2, color: Colors.white)),
              SizedBox(width: 12),
              Text('Тусламж хайж байна...',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold)),
            ],
          ),
        );
      case SosState.responding:
        return Container(
          height: 60,
          decoration: BoxDecoration(
            color: Colors.blue.shade600,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.directions_run, color: Colors.white, size: 26),
              SizedBox(width: 10),
              Text('Тусламж ирж байна!',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold)),
            ],
          ),
        );
      case SosState.resolved:
        return Container(
          height: 60,
          decoration: BoxDecoration(
            color: Colors.green.shade600,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.check_circle, color: Colors.white, size: 26),
              SizedBox(width: 10),
              Text('Шийдэгдлээ',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold)),
            ],
          ),
        );
    }
  }
}
