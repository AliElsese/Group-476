import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_NOTES_KEY = 'memories_autograph_notes_v1';

export const STICKY_COLORS = [
  {
    id: 'amber',
    label: 'أصفر دافئ',
    swatch: '#FBBF24',
    cardClass: 'bg-amber-400/15 border-amber-400/35 text-amber-50',
    badgeClass: 'bg-amber-400/20 text-amber-200',
  },
  {
    id: 'rose',
    label: 'وردي كورال',
    swatch: '#FB7185',
    cardClass: 'bg-rose-500/15 border-rose-400/35 text-rose-50',
    badgeClass: 'bg-rose-500/20 text-rose-200',
  },
  {
    id: 'indigo',
    label: 'بنفسجي نيلي',
    swatch: '#818CF8',
    cardClass: 'bg-indigo-500/15 border-indigo-400/35 text-indigo-50',
    badgeClass: 'bg-indigo-500/20 text-indigo-200',
  },
  {
    id: 'cyan',
    label: 'سماوي نيون',
    swatch: '#22D3EE',
    cardClass: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-50',
    badgeClass: 'bg-cyan-500/20 text-cyan-200',
  },
  {
    id: 'emerald',
    label: 'أخضر نعناعي',
    swatch: '#34D399',
    cardClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-50',
    badgeClass: 'bg-emerald-500/20 text-emerald-200',
  },
  {
    id: 'fuchsia',
    label: 'فوشيا عصري',
    swatch: '#E879F9',
    cardClass: 'bg-fuchsia-500/15 border-fuchsia-400/35 text-fuchsia-50',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200',
  },
];

export function getStickyColor(colorId) {
  return STICKY_COLORS.find((c) => c.id === colorId) || STICKY_COLORS[0];
}

function loadLocalNotes() {
  try {
    const raw = localStorage.getItem(LOCAL_NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalNotes(list) {
  try {
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage error:', err);
  }
}

export const autographService = {
  /**
   * Fetch ONLY the sticky notes addressed to the logged-in member.
   * Other members' messages are never fetched to this client.
   */
  async listForRecipient(recipientStudentId) {
    if (!recipientStudentId) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('autograph_notes')
        .select('*')
        .eq('recipient_student_id', recipientStudentId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    }

    return loadLocalNotes().filter((n) => n.recipient_student_id === recipientStudentId);
  },

  async addNote({ groupCode, recipientStudentId, authorName, isAnonymous, message, noteColor }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    const record = {
      group_code: cleanGroup,
      recipient_student_id: recipientStudentId,
      author_name: isAnonymous ? 'مجهول' : (authorName || '').trim() || 'عضو من الجروب',
      is_anonymous: Boolean(isAnonymous),
      message: message.trim(),
      note_color: noteColor || 'amber',
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('autograph_notes')
        .insert(record)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const list = loadLocalNotes();
    const created = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: new Date().toISOString(),
      ...record,
    };
    list.unshift(created);
    saveLocalNotes(list);
    return created;
  },

  /**
   * Subscribe in realtime ONLY to notes sent to the logged-in member.
   */
  subscribeForRecipient(recipientStudentId, onChange) {
    if (!recipientStudentId) return () => {};

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel(`my-autographs-${recipientStudentId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'autograph_notes',
            filter: `recipient_student_id=eq.${recipientStudentId}`,
          },
          onChange
        )
        .subscribe();

      return () => {
        client.removeChannel(channel);
      };
    }

    const handler = (e) => {
      if (e.key === LOCAL_NOTES_KEY) onChange();
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },
};
