import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USERS: '@notes_app_users',
  CURRENT_USER: '@notes_app_current_user',
  NOTES: (username) => `@notes_app_notes_${username}`,
};

const useAsyncStorageState = (key, initialValue) => {
  const [state, setState] = useState(initialValue);
  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(key);
      if (saved != null) {
        setState(JSON.parse(saved));
      }
    })();
  }, [key]);

  useEffect(() => {
    AsyncStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
};

export default function App() {
  const [users, setUsers] = useAsyncStorageState(STORAGE_KEYS.USERS, {});
  const [currentUser, setCurrentUser] = useAsyncStorageState(
    STORAGE_KEYS.CURRENT_USER,
    null
  );
  const notesKey = useMemo(
    () => (currentUser ? STORAGE_KEYS.NOTES(currentUser.username) : null),
    [currentUser]
  );
  const [notes, setNotes] = useAsyncStorageState(notesKey, []);

  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteBody, setNewNoteBody] = useState('');
  const [showProfile, setShowProfile] = useState(false);

  const resetAuthFields = () => {
    setUsername('');
    setPassword('');
  };

  const handleSignup = () => {
    const trimmed = username.trim();
    if (!trimmed || !password) {
      Alert.alert('Validation', 'Please enter a username and password.');
      return;
    }

    if (users[trimmed]) {
      Alert.alert('Signup failed', 'Username already exists. Please login.');
      return;
    }

    const nextUsers = {
      ...users,
      [trimmed]: {
        username: trimmed,
        password,
        createdAt: Date.now(),
      },
    };

    setUsers(nextUsers);
    setCurrentUser({ username: trimmed });
    resetAuthFields();
  };

  const handleLogin = () => {
    const trimmed = username.trim();
    if (!trimmed || !password) {
      Alert.alert('Validation', 'Please enter a username and password.');
      return;
    }

    const user = users[trimmed];
    if (!user || user.password !== password) {
      Alert.alert('Login failed', 'Invalid username or password.');
      return;
    }

    setCurrentUser({ username: trimmed });
    resetAuthFields();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setNotes([]);
  };

  const addNote = () => {
    const title = newNoteTitle.trim();
    const body = newNoteBody.trim();
    if (!title) {
      Alert.alert('Validation', 'Please provide a title for your note.');
      return;
    }

    const note = {
      id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      title,
      body,
      createdAt: Date.now(),
    };

    setNotes([note, ...notes]);
    setNewNoteTitle('');
    setNewNoteBody('');
  };

  const deleteNote = (id) => {
    setNotes(notes.filter((note) => note.id !== id));
  };

  const renderNote = ({ item }) => (
    <View style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>{item.title}</Text>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteNote(item.id)}
        >
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
      {item.body ? <Text style={styles.noteBody}>{item.body}</Text> : null}
      <Text style={styles.noteDate}>
        {new Date(item.createdAt).toLocaleString()}
      </Text>
    </View>
  );

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.box}>
          <Text style={styles.title}>Notes App</Text>
          <Text style={styles.subtitle}>{authMode === 'login' ? 'Login' : 'Signup'}</Text>

          <TextInput
            placeholder="Username"
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
          <TextInput
            placeholder="Password"
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Button
            title={authMode === 'login' ? 'Login' : 'Create account'}
            onPress={authMode === 'login' ? handleLogin : handleSignup}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>
              {authMode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login');
                resetAuthFields();
              }}
            >
              <Text style={styles.switchLink}>
                {authMode === 'login' ? 'Sign up' : 'Login'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.welcome}>Welcome, {currentUser.username}!</Text>
          <View style={styles.headerButtons}>
            <Button title="Profile" onPress={() => setShowProfile(true)} />
            <Button title="Logout" onPress={handleLogout} color="#d9534f" />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionTitle}>Create a new note</Text>
          <TextInput
            placeholder="Title"
            style={styles.input}
            value={newNoteTitle}
            onChangeText={setNewNoteTitle}
          />
          <TextInput
            placeholder="Body (optional)"
            style={[styles.input, styles.multiline]}
            value={newNoteBody}
            onChangeText={setNewNoteBody}
            multiline
          />
          <Button title="Add note" onPress={addNote} />

          <Text style={[styles.sectionTitle, styles.notesTitle]}>Your notes</Text>
          {notes.length === 0 ? (
            <Text style={styles.emptyText}>No notes yet — create one above.</Text>
          ) : (
            <FlatList
              data={notes}
              keyExtractor={(item) => item.id}
              renderItem={renderNote}
              contentContainerStyle={styles.notesList}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </ScrollView>

        <Modal visible={showProfile} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Profile</Text>
              <Text style={styles.modalLabel}>Username</Text>
              <Text style={styles.modalValue}>{currentUser.username}</Text>
              <Text style={styles.modalLabel}>Notes saved</Text>
              <Text style={styles.modalValue}>{notes.length}</Text>
              <Button title="Close" onPress={() => setShowProfile(false)} />
            </View>
          </View>
        </Modal>

        <StatusBar style="auto" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: '#f7f8fa',
  },
  box: {
    marginTop: 32,
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 18,
  },
  input: {
    borderColor: '#d1d5db',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  switchText: {
    color: '#4b5563',
    marginRight: 8,
  },
  switchLink: {
    color: '#2563eb',
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  welcome: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  content: {
    padding: 16,
    paddingBottom: 80,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  notesTitle: {
    marginTop: 24,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 15,
    marginTop: 8,
  },
  notesList: {
    paddingBottom: 80,
  },
  noteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  noteBody: {
    color: '#374151',
    marginBottom: 8,
  },
  noteDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f87171',
  },
  deleteButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
  },
  modalValue: {
    fontSize: 16,
    marginTop: 4,
  },
});
