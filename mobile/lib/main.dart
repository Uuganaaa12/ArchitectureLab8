import 'package:flutter/material.dart';
import 'core/session.dart';
import 'screens/login_screen.dart';
import 'screens/main_page.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const SosApp());
}

class SosApp extends StatelessWidget {
  const SosApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'SOS Emergency',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: Colors.red),
          useMaterial3: true,
        ),
        home: const AppShell(),
      );
}

class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  Session? _session;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    Session.load().then((s) => setState(() {
          _session = s;
          _loading = false;
        }));
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_session == null) {
      return LoginPage(onLogin: (s) => setState(() => _session = s));
    }
    return MainPage(
      session: _session!,
      onLogout: () async {
        await Session.clear();
        setState(() => _session = null);
      },
    );
  }
}
