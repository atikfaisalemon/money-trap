import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useGlassTheme } from '../theme';
import { GlassButton, GlassInput, GlassModal, GlassSurface } from './glass';
import { useMoneyTrap } from '../db/MoneyTrapContext';

interface SimpleContact {
  id: string;
  name: string;
  phone: string;
}

export function AddPersonModal() {
  const { theme } = useGlassTheme();
  const router = useRouter();
  const { addPersonModalVisible, closeAddPersonModal, addBorrower, t } =
    useMoneyTrap();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const [contacts, setContacts] = useState<SimpleContact[]>([]);
  const [contactQuery, setContactQuery] = useState('');

  useEffect(() => {
    if (!addPersonModalVisible) {
      setName('');
      setPhone('');
      setDueDate('');
      setNote('');
      setError('');
      setContactPickerOpen(false);
      setContactQuery('');
    }
  }, [addPersonModalVisible]);

  const handleOpenContacts = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t.contactsPermTitle, t.contactsPermBody);
        return;
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.PhoneNumbers],
        sort: Contacts.SortTypes.FirstName,
      });

      const list: SimpleContact[] = [];
      for (const item of data) {
        const number = item.phoneNumbers?.[0]?.number;
        const displayName = item.name?.trim();
        if (displayName && number) {
          list.push({
            id: item.id ?? `${displayName}-${number}`,
            name: displayName,
            phone: number,
          });
        }
      }

      setContacts(list);
      setContactPickerOpen(true);
    } catch {
      Alert.alert(t.contactsUnavailableTitle, t.contactsUnavailableBody);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError(t.errorEnterName);
      return;
    }
    if (!phone.trim()) {
      setError(t.errorEnterPhone);
      return;
    }

    setError('');
    setSaving(true);
    try {
      const newId = await addBorrower({
        name: name.trim(),
        phone: phone.trim(),
        dueDate: dueDate.trim() || undefined,
        note: note.trim() || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      closeAddPersonModal();
      router.push(`/person/${newId}`);
    } catch {
      setError(t.errorSaveAccount);
    } finally {
      setSaving(false);
    }
  };

  const filteredContacts = contactQuery.trim()
    ? contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(contactQuery.toLowerCase()) ||
          c.phone.includes(contactQuery)
      )
    : contacts.slice(0, 40);

  return (
    <GlassModal
      visible={addPersonModalVisible}
      onClose={closeAddPersonModal}
      title={contactPickerOpen ? t.selectContactTitle : t.newPersonTitle}
      subtitle={contactPickerOpen ? t.selectContactSub : t.newPersonSub}
      presentation="sheet"
    >
      {contactPickerOpen ? (
        <View style={styles.pickerContainer}>
          <GlassInput
            placeholder={t.searchContactsPlaceholder}
            leftIcon="search"
            value={contactQuery}
            onChangeText={setContactQuery}
            containerStyle={styles.pickerSearch}
          />
          <FlatList
            data={filteredContacts}
            keyExtractor={(item) => item.id}
            style={styles.contactList}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text
                style={[
                  theme.typography.callout,
                  styles.emptyContacts,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.noContactsFound}
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setName(item.name);
                  setPhone(item.phone);
                  setContactPickerOpen(false);
                }}
                style={({ pressed }) => [
                  styles.contactRow,
                  {
                    borderBottomColor: theme.colors.divider,
                    backgroundColor: pressed
                      ? theme.colors.glassFillSubtle
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {item.name}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {item.phone}
                </Text>
              </Pressable>
            )}
          />
          <GlassButton
            title={t.backToForm}
            variant="glass"
            onPress={() => setContactPickerOpen(false)}
            fullWidth
            style={styles.backBtn}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Pressable onPress={handleOpenContacts} style={styles.contactsLink}>
            <GlassSurface
              tone="subtle"
              borderRadius={theme.radii.pill}
              borderColor={theme.colors.accentBorder}
              backgroundColor={theme.colors.accentSoft}
              sheen="none"
              topHighlight={false}
              contentStyle={styles.contactsLinkInner}
            >
              <Ionicons
                name="person-add-outline"
                size={15}
                color={theme.colors.accent}
              />
              <Text
                style={[
                  theme.typography.callout,
                  { color: theme.colors.accent, fontWeight: '600' },
                ]}
              >
                {t.pickFromContacts}
              </Text>
            </GlassSurface>
          </Pressable>

          <GlassInput
            label={t.fieldFullName}
            placeholder={t.namePlaceholder}
            leftIcon="person-outline"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />

          <GlassInput
            label={t.fieldWhatsAppNumber}
            placeholder={t.phonePlaceholder}
            leftIcon="logo-whatsapp"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <GlassInput
            label={t.fieldExpectedReturnDate}
            placeholder={t.returnDatePlaceholder}
            leftIcon="calendar-outline"
            value={dueDate}
            onChangeText={setDueDate}
          />

          <GlassInput
            label={t.fieldNoteOptional}
            placeholder={t.personNotePlaceholder}
            leftIcon="document-text-outline"
            value={note}
            onChangeText={setNote}
          />

          {error ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {error}
            </Text>
          ) : null}

          <GlassButton
            title={t.ctaCreateAccount}
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            onPress={handleSave}
            style={styles.submitBtn}
          />
        </ScrollView>
      )}
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  contactsLink: {
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  contactsLinkInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  submitBtn: {
    marginTop: 6,
  },
  pickerContainer: {
    maxHeight: 380,
  },
  pickerSearch: {
    marginBottom: 10,
  },
  contactList: {
    maxHeight: 240,
  },
  contactRow: {
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  emptyContacts: {
    textAlign: 'center',
    paddingVertical: 28,
  },
  backBtn: {
    marginTop: 12,
  },
});
