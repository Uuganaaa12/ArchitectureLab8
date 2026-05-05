import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../widgets/sos_map.dart';
import '../widgets/status_chip.dart';

class HistoryTab extends StatefulWidget {
  final Session session;
  const HistoryTab({super.key, required this.session});

  @override
  State<HistoryTab> createState() => _HistoryTabState();
}

class _HistoryTabState extends State<HistoryTab> {
  List<dynamic> _list = [];
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final res = await Api.get('/sos/history', token: widget.session.token);
      if (res.statusCode == 200 && mounted) {
        final data = jsonDecode(res.body);
        setState(() => _list = data is List ? data : []);
      }
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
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
              SosMap(center: LatLng(lat, lng), height: 280),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      Text(
                        formatPhone(sos['student']?['phone']),
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      const Spacer(),
                      statusChip(sos['status'] ?? ''),
                    ]),
                    const Divider(height: 16),
                    if (sos['student']?['phone'] != null)
                      _row(Icons.phone, 'Сурагч',
                          formatPhone(sos['student']?['phone'])),
                    if (sos['floor'] != null)
                      _row(Icons.stairs, 'Давхар', '${sos['floor']} давхар'),
                    if (sos['message'] != null)
                      _row(Icons.message_outlined, 'Мэдэгдэл',
                          sos['message']),
                    if (sos['responder'] != null)
                      _row(Icons.person, 'Хариу өгсөн',
                          formatPhone(sos['responder']?['phone']),
                          color: Colors.blue),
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
                        child: const Text('Хаах')),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _row(IconData icon, String label, String value, {Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 15, color: color ?? Colors.grey),
          const SizedBox(width: 8),
          Text('$label: ',
              style: const TextStyle(
                  fontWeight: FontWeight.w500, fontSize: 13)),
          Expanded(
              child:
                  Text(value, style: TextStyle(fontSize: 13, color: color))),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: _fetch,
      child: _loading
          ? const Center(child: CircularProgressIndicator())
          : _list.isEmpty
              ? ListView(
                  children: const [
                    SizedBox(height: 80),
                    Icon(Icons.history, size: 64, color: Colors.grey),
                    SizedBox(height: 16),
                    Text('Түүх хоосон',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.grey)),
                  ],
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: _list.length,
                  itemBuilder: (_, i) {
                    final sos = _list[i];
                    final phone = formatPhone(sos['student']?['phone']);
                    return Card(
                      margin: const EdgeInsets.only(bottom: 8),
                      child: ListTile(
                        onTap: () => _showDetail(sos),
                        leading: CircleAvatar(
                          backgroundColor: Colors.red.shade50,
                          child: const Icon(Icons.location_on,
                              color: Colors.red),
                        ),
                        title: Row(children: [
                          Text(phone,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w600)),
                          const Spacer(),
                          statusChip(sos['status'] ?? ''),
                        ]),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 4),
                            if (sos['floor'] != null)
                              Text('${sos['floor']} давхар',
                                  style: const TextStyle(fontSize: 12)),
                            if (sos['message'] != null)
                              Text(
                                '${sos['message']}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12),
                              ),
                            const Text('Газрын зураг харах →',
                                style: TextStyle(
                                    color: Colors.blue, fontSize: 12)),
                          ],
                        ),
                        isThreeLine: true,
                      ),
                    );
                  },
                ),
    );
  }
}
