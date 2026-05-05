import 'package:flutter/material.dart';
import '../core/session.dart';
import 'active_sos_screen.dart';
import 'history_screen.dart';
import 'student_sos_screen.dart';

class MainPage extends StatefulWidget {
  final Session session;
  final VoidCallback onLogout;
  const MainPage({super.key, required this.session, required this.onLogout});

  @override
  State<MainPage> createState() => _MainPageState();
}

class _MainPageState extends State<MainPage> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final s = widget.session;
    return Scaffold(
      appBar: AppBar(
        title: Row(children: [
          const Icon(Icons.emergency, color: Colors.red),
          const SizedBox(width: 8),
          Text(s.phone, style: const TextStyle(fontSize: 15)),
        ]),
        actions: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 8),
            padding:
                const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: s.isResponder ? Colors.blue : Colors.orange,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Text(s.role,
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.bold)),
          ),
          const SizedBox(width: 4),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: widget.onLogout,
            tooltip: 'Гарах',
          ),
        ],
      ),
      bottomNavigationBar: s.isResponder
          ? NavigationBar(
              selectedIndex: _tab,
              onDestinationSelected: (i) => setState(() => _tab = i),
              destinations: const [
                NavigationDestination(
                    icon: Icon(Icons.notifications_active),
                    label: 'Идэвхтэй SOS'),
                NavigationDestination(
                    icon: Icon(Icons.history), label: 'Түүх'),
              ],
            )
          : null,
      body: s.isResponder
          ? IndexedStack(
              index: _tab,
              children: [
                ActiveSosTab(session: s),
                HistoryTab(session: s),
              ],
            )
          : StudentSosTab(session: s),
    );
  }
}
