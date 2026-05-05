import 'dart:async';
import 'dart:convert';
import 'dart:html' as html;
import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import '../core/api.dart';
import '../core/geo.dart';
import '../core/session.dart';
import '../widgets/sos_map.dart';
import '../widgets/status_chip.dart';

class ActiveSosTab extends StatefulWidget {
  final Session session;
  const ActiveSosTab({super.key, required this.session});

  @override
  State<ActiveSosTab> createState() => _ActiveSosTabState();
}

class _ActiveSosTabState extends State<ActiveSosTab> {
  List<dynamic> _list = [];
  Set<String> _knownIds = {};
  Timer? _timer;
  String _err = '';
  LatLng? _myLocation;

  @override
  void initState() {
    super.initState();
    _requestNotificationPermission();
    _detectMyLocation();
    _fetch();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) => _fetch());
  }

  Future<void> _requestNotificationPermission() async {
    if (html.Notification.supported) {
      await html.Notification.requestPermission();
    }
  }

  Future<void> _detectMyLocation() async {
    final loc = await detectLocation();
    if (loc != null && mounted) setState(() => _myLocation = loc);
  }

  void _notifyNewSos(dynamic sos) {
    if (!html.Notification.supported) return;
    if (html.Notification.permission != 'granted') return;
    final phone = formatPhone(sos['student']?['phone']);
    final floor = sos['floor'] != null ? ' · ${sos['floor']} давхар' : '';
    html.Notification('🆘 Шинэ SOS!', body: '$phone$floor');
  }

  Future<void> _fetch() async {
    try {
      final res = await Api.get('/sos/active', token: widget.session.token);
      if (res.statusCode == 200 && mounted) {
        final data = jsonDecode(res.body);
        final newList = data is List ? data : [];
        for (final sos in newList) {
          final id = sos['id'] as String;
          if (!_knownIds.contains(id)) _notifyNewSos(sos);
        }
        setState(() {
          _list = newList;
          _knownIds = newList.map<String>((s) => s['id'] as String).toSet();
          _err = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => _err = '$e');
    }
  }

  Future<void> _resolve(String id) async {
    try {
      final res = await Api.patch(
        '/sos/$id/resolve',
        {},
        token: widget.session.token,
      );
      if (res.statusCode == 200 && mounted) await _fetch();
    } catch (_) {}
  }

  Future<void> _respond(String id) async {
    final prev = List.of(_list);
    setState(() {
      _list = _list.map((s) {
        if (s['id'] == id) {
          final copy = Map<String, dynamic>.from(s);
          copy['status'] = 'RESPONDING';
          return copy;
        }
        return s;
      }).toList();
    });
    try {
      final res = await Api.patch(
        '/sos/$id/respond',
        {},
        token: widget.session.token,
      );
      if (res.statusCode == 200) {
        await _fetch();
      } else {
        setState(() => _list = prev);
      }
    } catch (_) {
      setState(() => _list = prev);
    }
  }

  void _showDetail(dynamic sos) {
    final lat = (sos['lat'] as num).toDouble();
    final lng = (sos['lng'] as num).toDouble();
    showDialog(
      context: context,
      builder: (_) => Dialog(
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: SizedBox(
          width: 520,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SosMap(
                center: LatLng(lat, lng),
                height: 300,
                myLocation: _myLocation,
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          formatPhone(sos['student']?['phone']),
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        const Spacer(),
                        statusChip(sos['status'] ?? 'PENDING'),
                      ],
                    ),
                    const Divider(height: 16),
                    _infoRow(
                      Icons.phone,
                      'Сурагч',
                      formatPhone(sos['student']?['phone']),
                    ),
                    _infoRow(
                      Icons.stairs,
                      'Давхар',
                      sos['floor'] ?? 'тодорхойгүй',
                    ),
                    _infoRow(
                      Icons.message_outlined,
                      'Мэдэгдэл',
                      sos['message'] ?? '—',
                    ),
                    if (sos['responder'] != null)
                      _infoRow(
                        Icons.person,
                        'Очсон',
                        formatPhone(sos['responder']?['phone']),
                        color: Colors.blue,
                      ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Хаах'),
                    ),
                    if (sos['status'] == 'PENDING') ...[
                      const SizedBox(width: 8),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.orange,
                        ),
                        onPressed: () {
                          Navigator.pop(context);
                          _respond(sos['id']);
                        },
                        icon: const Icon(Icons.directions_run),
                        label: const Text('Очлоо'),
                      ),
                    ],
                    if (sos['status'] == 'RESPONDING') ...[
                      const SizedBox(width: 8),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.green,
                        ),
                        onPressed: () {
                          Navigator.pop(context);
                          _resolve(sos['id']);
                        },
                        icon: const Icon(Icons.check_circle),
                        label: const Text('Шийдвэрлэгдсэн'),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value, {Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: color ?? Colors.grey),
          const SizedBox(width: 8),
          Text(
            '$label: ',
            style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13),
          ),
          Expanded(
            child: Text(value, style: TextStyle(fontSize: 13, color: color)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          color: Colors.blue.shade50,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Row(
            children: [
              Icon(
                _myLocation != null ? Icons.my_location : Icons.location_off,
                size: 16,
                color: _myLocation != null ? Colors.blue : Colors.grey,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  _myLocation != null
                      ? 'Таны байршил тодорхойлогдсон'
                      : 'Байршил тодорхойлогдоогүй',
                  style: TextStyle(
                    fontSize: 13,
                    color: _myLocation != null
                        ? Colors.blue.shade700
                        : Colors.grey,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              TextButton.icon(
                onPressed: _detectMyLocation,
                icon: const Icon(Icons.refresh, size: 16),
                label: const Text('Шинэчлэх', style: TextStyle(fontSize: 12)),
                style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _fetch,
            child: _list.isEmpty
                ? ListView(
                    children: [
                      const SizedBox(height: 80),
                      Icon(
                        _err.isNotEmpty
                            ? Icons.wifi_off
                            : Icons.check_circle_outline,
                        size: 64,
                        color: _err.isNotEmpty
                            ? Colors.red.shade300
                            : Colors.green.shade300,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        _err.isNotEmpty
                            ? 'Холболтын алдаа: $_err'
                            : 'Одоогоор идэвхтэй SOS байхгүй',
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Colors.grey),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: _list.length,
                    itemBuilder: (_, i) {
                      final sos = _list[i];
                      final lat = (sos['lat'] as num).toDouble();
                      final lng = (sos['lng'] as num).toDouble();
                      final isPending = sos['status'] == 'PENDING';
                      return Card(
                        margin: const EdgeInsets.only(bottom: 14),
                        elevation: isPending ? 4 : 1,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: isPending
                              ? const BorderSide(color: Colors.orange, width: 2)
                              : BorderSide.none,
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          children: [
                            GestureDetector(
                              onTap: () => _showDetail(sos),
                              child: SosMap(
                                center: LatLng(lat, lng),
                                height: 170,
                                myLocation: _myLocation,
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(12),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        formatPhone(sos['student']?['phone']),
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 14,
                                        ),
                                      ),
                                      const Spacer(),
                                      statusChip(sos['status'] ?? 'PENDING'),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  if (sos['floor'] != null)
                                    Row(
                                      children: [
                                        const Icon(
                                          Icons.stairs,
                                          size: 14,
                                          color: Colors.grey,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          '${sos['floor']} давхар',
                                          style: const TextStyle(fontSize: 13),
                                        ),
                                      ],
                                    ),
                                  if (sos['message'] != null) ...[
                                    const SizedBox(height: 2),
                                    Row(
                                      children: [
                                        const Icon(
                                          Icons.message_outlined,
                                          size: 14,
                                          color: Colors.grey,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            '${sos['message']}',
                                            style: const TextStyle(
                                              fontSize: 13,
                                            ),
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  if (sos['responder'] != null) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const Icon(
                                          Icons.person,
                                          size: 14,
                                          color: Colors.blue,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          formatPhone(
                                            sos['responder']?['phone'],
                                          ),
                                          style: const TextStyle(
                                            fontSize: 13,
                                            color: Colors.blue,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  const SizedBox(height: 8),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.end,
                                    children: [
                                      TextButton.icon(
                                        onPressed: () => _showDetail(sos),
                                        icon: const Icon(Icons.map, size: 16),
                                        label: const Text('Газрын зураг'),
                                      ),
                                      if (isPending) ...[
                                        const SizedBox(width: 8),
                                        FilledButton.icon(
                                          style: FilledButton.styleFrom(
                                            backgroundColor: Colors.orange,
                                          ),
                                          onPressed: () => _respond(sos['id']),
                                          icon: const Icon(
                                            Icons.directions_run,
                                            size: 18,
                                          ),
                                          label: const Text('Очлоо'),
                                        ),
                                      ],
                                      if (sos['status'] == 'RESPONDING') ...[
                                        const SizedBox(width: 8),
                                        FilledButton.icon(
                                          style: FilledButton.styleFrom(
                                            backgroundColor: Colors.green,
                                          ),
                                          onPressed: () => _resolve(sos['id']),
                                          icon: const Icon(
                                            Icons.check_circle,
                                            size: 18,
                                          ),
                                          label: const Text('Шийдвэрлэгдсэн'),
                                        ),
                                      ],
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}
