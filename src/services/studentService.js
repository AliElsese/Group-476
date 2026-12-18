import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_KEY = 'memories_step1_students_v1';

function loadLocalStudents() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalStudents(list) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage quota exceeded:', err);
  }
}

/**
 * Hash passcode + email using SHA-256 so raw passcodes are never stored in plain text.
 */
export async function hashPasscode(passcode, email) {
  const input = `${(email || '').trim().toLowerCase()}::${(passcode || '').trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-HTTPS LAN testing
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

async function uploadDataUrlToStorage(dataUrl, pathPrefix) {
  if (!isSupabaseConfigured || !supabase || !dataUrl?.startsWith('data:')) {
    return dataUrl;
  }

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const filePath = `${pathPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from('student-photos')
      .upload(filePath, blob, { contentType: blob.type || 'image/jpeg', upsert: true });

    if (!error) {
      const { data } = supabase.storage.from('student-photos').getPublicUrl(filePath);
      return data.publicUrl;
    }
  } catch (err) {
    console.warn('Storage upload fallback to data URL:', err);
  }

  return dataUrl;
}

export const studentService = {
  isOnlineMode: isSupabaseConfigured,

  normalizeEmail(email) {
    return (email || '').trim().toLowerCase();
  },

  normalizeGroupCode(code) {
    return (code || '').trim().toUpperCase();
  },

  async findByEmailAndGroup(email, groupCode) {
    const cleanEmail = this.normalizeEmail(email);
    const cleanGroup = this.normalizeGroupCode(groupCode);
    if (!cleanEmail || !cleanGroup) return null;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('email', cleanEmail)
        .eq('group_code', cleanGroup)
        .maybeSingle();
      if (error) throw error;
      return data;
    }

    const list = loadLocalStudents();
    return list.find((s) => s.email === cleanEmail && s.group_code === cleanGroup) || null;
  },

  /**
   * Verify member login using Email + Group Code + Secret Passcode.
   */
  async verifyLogin(email, groupCode, passcode) {
    const existing = await this.findByEmailAndGroup(email, groupCode);
    if (!existing) {
      return { status: 'not_found', student: null };
    }

    const hashed = await hashPasscode(passcode, email);

    // Backward compatibility: if an early test account had no passcode yet, bind this passcode now
    if (!existing.passcode_hash) {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase
          .from('students')
          .update({ passcode_hash: hashed })
          .eq('id', existing.id)
          .select()
          .single();
        return { status: 'ok', student: data || { ...existing, passcode_hash: hashed } };
      }
      const list = loadLocalStudents();
      const idx = list.findIndex((s) => s.id === existing.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], passcode_hash: hashed };
        saveLocalStudents(list);
        return { status: 'ok', student: list[idx] };
      }
      return { status: 'ok', student: existing };
    }

    if (existing.passcode_hash !== hashed) {
      return { status: 'wrong_passcode', student: null };
    }

    return { status: 'ok', student: existing };
  },

  async saveStudentProfile({
    name,
    email,
    groupCode,
    passcode,
    originalPhotoDataUrl,
    caricaturePhotoDataUrl,
    personalityAnswers,
    personalityTitle,
    personalitySummary,
    caricatureMode,
  }) {
    const cleanEmail = this.normalizeEmail(email);
    const cleanGroup = this.normalizeGroupCode(groupCode);
    const passcodeHash = passcode ? await hashPasscode(passcode, cleanEmail) : '';

    const [originalUrl, caricatureUrl] = await Promise.all([
      uploadDataUrlToStorage(originalPhotoDataUrl, `${cleanGroup}/originals`),
      uploadDataUrlToStorage(caricaturePhotoDataUrl, `${cleanGroup}/caricatures`),
    ]);

    const record = {
      name: name.trim(),
      email: cleanEmail,
      group_code: cleanGroup,
      ...(passcodeHash ? { passcode_hash: passcodeHash } : {}),
      original_photo_url: originalUrl,
      caricature_photo_url: caricatureUrl,
      personality_answers: personalityAnswers,
      personality_title: personalityTitle,
      personality_summary: personalitySummary,
      caricature_mode: caricatureMode,
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .upsert(record, { onConflict: 'email,group_code' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const list = loadLocalStudents();
    const idx = list.findIndex((s) => s.email === cleanEmail && s.group_code === cleanGroup);
    const saved = {
      id: idx >= 0 ? list[idx].id : `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: idx >= 0 ? list[idx].created_at : new Date().toISOString(),
      passcode_hash: passcodeHash || (idx >= 0 ? list[idx].passcode_hash : ''),
      ...record,
    };

    if (idx >= 0) {
      list[idx] = saved;
    } else {
      list.unshift(saved);
    }
    saveLocalStudents(list);
    return saved;
  },

  async listByGroup(groupCode) {
    const cleanGroup = this.normalizeGroupCode(groupCode);
    if (!cleanGroup) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .select('id, name, email, group_code, original_photo_url, caricature_photo_url, personality_title, personality_summary, caricature_mode, created_at')
        .eq('group_code', cleanGroup)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }

    return loadLocalStudents().filter((s) => s.group_code === cleanGroup);
  },

  subscribeGroup(groupCode, onChange) {
    const cleanGroup = this.normalizeGroupCode(groupCode);
    if (!cleanGroup) return () => {};

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel(`group-students-${cleanGroup}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'students',
            filter: `group_code=eq.${cleanGroup}`,
          },
          onChange
        )
        .subscribe();

      return () => {
        client.removeChannel(channel);
      };
    }

    const handler = (e) => {
      if (e.key === LOCAL_KEY) onChange();
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },
};
