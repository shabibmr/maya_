import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme, CategoryType, categoryConfig } from '../theme';
import { useMayaStore } from '../store/useMayaStore';
import {
  MayaItem, CalendarAction, EmailAction,
  ResearchAction, ShoppingAction, ActionData,
} from '../types';
import { executeAction } from '../services/actionEngine';

interface Props {
  category: CategoryType;
  onBack: () => void;
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function formatDate(date: Date): string {
  const d = new Date(date);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now.getTime() - 86400000);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function CalendarResult({ data }: { data: CalendarAction }) {
  return (
    <View style={s.actionResult}>
      <Text style={s.actionLabel}>
        {data.eventCreated ? '✓ ADDED TO CALENDAR' : 'EVENT DETAILS'}
      </Text>
      <Text style={s.actionTitle}>{data.title}</Text>
      {data.date && <Text style={s.actionDetail}>📅 {data.date}{data.time ? ` at ${data.time}` : ''}</Text>}
      {data.duration && <Text style={s.actionDetail}>⏱ {data.duration} minutes</Text>}
      {data.location && <Text style={s.actionDetail}>📍 {data.location}</Text>}
      {data.eventCreated ? (
        <Text style={[s.actionDetail, { color: '#5ec4a0', marginTop: 8 }]}>
          ✓ Event saved to your calendar
        </Text>
      ) : data.calendarUrl ? (
        <TouchableOpacity style={s.actionButton} onPress={() => Linking.openURL(data.calendarUrl!)}>
          <Text style={s.actionButtonText}>Add to Google Calendar →</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function EmailResult({ data }: { data: EmailAction }) {
  return (
    <View style={s.actionResult}>
      <Text style={s.actionLabel}>EMAIL DRAFT</Text>
      {data.to && <Text style={s.actionDetail}>To: {data.to}</Text>}
      <Text style={s.actionSubject}>Subject: {data.subject}</Text>
      <View style={s.emailBody}>
        <Text style={s.emailBodyText}>{data.body}</Text>
      </View>
      {data.mailtoUrl && (
        <TouchableOpacity style={s.actionButton} onPress={() => Linking.openURL(data.mailtoUrl!)}>
          <Text style={s.actionButtonText}>Open in Email App →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// Strip citation tags that Claude's web search adds
function stripCites(text: string): string {
  if (!text) return text;
  return text.replace(/<cite[^>]*>/g, '').replace(/<\/cite>/g, '').trim();
}

function ResearchResult({ data }: { data: ResearchAction }) {
  const cleanSummary = stripCites(data.summary);
  const hasContent = cleanSummary && cleanSummary !== 'No summary available.';

  return (
    <View style={s.actionResult}>
      <Text style={s.actionLabel}>RESEARCH</Text>
      <Text style={s.actionTitle}>{stripCites(data.query)}</Text>
      {hasContent && (
        <View style={s.researchSummary}>
          <Text style={s.summaryText}>{cleanSummary}</Text>
        </View>
      )}
      {data.findings.filter(f => f.title || f.snippet).map((f, i) => (
        <View key={i} style={s.findingCard}>
          {f.title && <Text style={s.findingTitle}>{stripCites(f.title)}</Text>}
          {f.snippet && <Text style={s.findingSnippet}>{stripCites(f.snippet)}</Text>}
          {f.source && <Text style={s.findingSource}>{f.source}</Text>}
          {f.url && (
            <TouchableOpacity onPress={() => Linking.openURL(f.url!)}>
              <Text style={s.linkText}>Read more →</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      {!hasContent && data.findings.length === 0 && (
        <View style={s.researchSummary}>
          <Text style={[s.summaryText, { fontStyle: 'italic', opacity: 0.5 }]}>
            Research completed — no structured results returned.
          </Text>
        </View>
      )}
    </View>
  );
}

function ShoppingResult({ data }: { data: ShoppingAction }) {
  return (
    <View style={s.actionResult}>
      <Text style={s.actionLabel}>SHOPPING OPTIONS</Text>
      <Text style={s.actionTitle}>{data.query}</Text>
      {data.options.map((o, i) => (
        <View key={i} style={s.shopOption}>
          <View style={s.shopHeader}>
            <Text style={s.shopName}>{o.name}</Text>
            {o.price && <Text style={s.shopPrice}>{o.price}</Text>}
          </View>
          {o.description && <Text style={s.shopDesc}>{o.description}</Text>}
          {o.url && (
            <TouchableOpacity onPress={() => Linking.openURL(o.url!)}>
              <Text style={s.linkText}>View →</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </View>
  );
}

function ActionResultView({ data }: { data: ActionData }) {
  switch (data.type) {
    case 'calendar': return <CalendarResult data={data} />;
    case 'email': return <EmailResult data={data} />;
    case 'research': return <ResearchResult data={data} />;
    case 'shopping': return <ShoppingResult data={data} />;
    default: return null;
  }
}

export function CategoryDetailScreen({ category, onBack }: Props) {
  const { items, markDone, dismissItem, updateItem } = useMayaStore();
  const [executingId, setExecutingId] = useState<string | null>(null);
  const config = categoryConfig[category];

  const categoryItems = items
    .filter((i) => i.category === category && i.status !== 'dismissed' && i.status !== 'done')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const doneItems = items
    .filter((i) => i.category === category && i.status === 'done')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const canAct = ['calendar', 'email', 'research', 'shopping'].includes(category);

  const handleExecute = async (item: MayaItem) => {
    setExecutingId(item.id);
    updateItem(item.id, { status: 'acting' as any, statusDetail: 'Maya is working on this...' });
    try {
      const actionData = await executeAction(item);
      if (actionData) {
        const msgs: Record<string, string> = {
          calendar: 'Event ready — tap to add to calendar',
          email: 'Draft ready — tap to open in email',
          research: 'Research brief ready',
          shopping: 'Options found',
        };
        updateItem(item.id, {
          status: 'ready',
          statusDetail: msgs[actionData.type] || 'Ready',
          actionData,
        });
      }
    } catch (err) {
      updateItem(item.id, { status: 'ready', statusDetail: 'Failed — try again' });
    }
    setExecutingId(null);
  };

  const actLabel: Record<string, string> = {
    calendar: '📅 Prepare Event',
    email: '✉️ Draft Email',
    research: '🔍 Research This',
    shopping: '🎁 Find Options',
  };

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={s.titleRow}>
          <Text style={s.iconText}>{config.icon}</Text>
          <Text style={s.title}>{config.label}</Text>
        </View>
        <Text style={s.subtitle}>
          {categoryItems.length === 0 ? 'Nothing here yet' : `${categoryItems.length} item${categoryItems.length > 1 ? 's' : ''}`}
        </Text>
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {categoryItems.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>Tell Maya about anything related to {config.label.toLowerCase()} and it'll appear here.</Text>
          </View>
        ) : (
          categoryItems.map((item) => (
            <View key={item.id} style={s.card}>
              <View style={s.cardHeader}>
                <View style={[s.dot, { backgroundColor: config.color }]} />
                <Text style={s.cardTime}>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</Text>
              </View>

              <Text style={s.rawText}>"{item.rawText}"</Text>
              {item.statusDetail && <Text style={s.statusText}>→ {item.statusDetail}</Text>}

              {item.actionData && <ActionResultView data={item.actionData} />}

              <View style={s.actions}>
                {canAct && !item.actionData && executingId !== item.id && (
                  <TouchableOpacity style={s.actBtn} onPress={() => handleExecute(item)}>
                    <Text style={s.actBtnText}>{actLabel[category] || 'Act'}</Text>
                  </TouchableOpacity>
                )}

                {executingId === item.id && (
                  <View style={s.executing}>
                    <ActivityIndicator size="small" color={theme.colors.gold} />
                    <Text style={s.executingText}>Maya is working...</Text>
                  </View>
                )}

                <TouchableOpacity style={s.doneBtn} onPress={() => markDone(item.id)}>
                  <Text style={s.doneBtnText}>✓ Done</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.dismissBtn} onPress={() => dismissItem(item.id)}>
                  <Text style={s.dismissBtnText}>Dismiss</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {doneItems.length > 0 && (
          <View style={s.doneSection}>
            <Text style={s.doneLabel}>Completed</Text>
            {doneItems.map((item) => (
              <View key={item.id} style={s.doneItem}>
                <Text style={s.doneItemText}>✓ {item.actionSummary}</Text>
                <Text style={s.doneItemTime}>{formatDate(item.updatedAt)}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  backBtn: { paddingVertical: 8, marginBottom: 8 },
  backText: { fontSize: 14, color: theme.colors.gold },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconText: { fontSize: 28 },
  title: { fontSize: 24, fontWeight: '300', color: theme.colors.textLight },
  subtitle: { fontSize: 13, color: theme.colors.textMuted, marginTop: 4, paddingLeft: 40 },
  scroll: { flex: 1 },

  card: { marginHorizontal: 20, marginTop: 12, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.surface3, borderRadius: 14, padding: 18 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  cardTime: { fontSize: 11, color: theme.colors.textMuted },
  rawText: { fontSize: 15, color: theme.colors.textLight, fontWeight: '300', lineHeight: 22, fontStyle: 'italic', marginBottom: 8 },
  statusText: { fontSize: 12, color: theme.colors.textMuted, marginBottom: 14 },

  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 4 },
  actBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8, backgroundColor: theme.colors.gold },
  actBtnText: { fontSize: 13, color: '#1a181e', fontWeight: '600' },
  executing: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12 },
  executingText: { fontSize: 12, color: theme.colors.gold, fontStyle: 'italic' },
  doneBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, backgroundColor: theme.colors.goldSoft, borderWidth: 1, borderColor: theme.colors.gold + '30' },
  doneBtnText: { fontSize: 12, color: theme.colors.gold, fontWeight: '500' },
  dismissBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.border },
  dismissBtnText: { fontSize: 12, color: theme.colors.textMuted },

  // Action results
  actionResult: { marginTop: 12, marginBottom: 14, padding: 16, backgroundColor: theme.colors.bg, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border },
  actionLabel: { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: theme.colors.gold, marginBottom: 8 },
  actionTitle: { fontSize: 16, fontWeight: '500', color: theme.colors.textLight, marginBottom: 8 },
  actionDetail: { fontSize: 13, color: theme.colors.textMuted, marginBottom: 4 },
  actionSubject: { fontSize: 13, color: theme.colors.textLight, fontWeight: '500', marginBottom: 8 },
  actionButton: { marginTop: 12, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: theme.colors.gold, borderRadius: 8, alignSelf: 'flex-start' },
  actionButtonText: { fontSize: 13, color: '#1a181e', fontWeight: '600' },
  emailBody: { backgroundColor: theme.colors.surface2, borderRadius: 8, padding: 14, marginTop: 4 },
  emailBodyText: { fontSize: 13, color: theme.colors.textLight, fontWeight: '300', lineHeight: 20 },
  researchSummary: { backgroundColor: theme.colors.surface2, borderRadius: 8, padding: 14, marginBottom: 12 },
  summaryText: { fontSize: 13, color: theme.colors.textLight, fontWeight: '300', lineHeight: 20 },
  findingCard: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: theme.colors.border },
  findingTitle: { fontSize: 14, fontWeight: '500', color: theme.colors.textLight, marginBottom: 4 },
  findingSnippet: { fontSize: 12, color: theme.colors.textMuted, lineHeight: 18 },
  findingSource: { fontSize: 11, color: theme.colors.textMuted, fontStyle: 'italic', marginTop: 4 },
  linkText: { fontSize: 12, color: theme.colors.gold, marginTop: 4 },
  shopOption: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: theme.colors.border },
  shopHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shopName: { fontSize: 14, fontWeight: '500', color: theme.colors.textLight, flex: 1 },
  shopPrice: { fontSize: 13, color: theme.colors.gold, fontWeight: '500' },
  shopDesc: { fontSize: 12, color: theme.colors.textMuted, lineHeight: 18, marginTop: 4 },

  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, color: theme.colors.textMuted, fontStyle: 'italic', textAlign: 'center', lineHeight: 22 },
  doneSection: { marginTop: 32, marginHorizontal: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: theme.colors.border },
  doneLabel: { fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: theme.colors.textMuted, marginBottom: 12 },
  doneItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  doneItemText: { fontSize: 13, color: theme.colors.textMuted, flex: 1, textDecorationLine: 'line-through' },
  doneItemTime: { fontSize: 11, color: theme.colors.textMuted, opacity: 0.5 },
});
