// renderitza font.sf2 entrada.mid sortida.f32 [segons_max]: toca un MIDI i en desa el so (mono, float32, 44.100 Hz). El fa servir fabrica.py.
// Cal TinySoundFont (https://github.com/schellingb/TinySoundFont, llicència MIT): gcc -O2 -I TinySoundFont -o renderitza renderitza.c -lm
#define TSF_IMPLEMENTATION
#define TML_IMPLEMENTATION
#include "tsf.h"
#include "tml.h"
#include <stdio.h>
#include <stdlib.h>
int main(int c, char **v) {
  tsf *f = tsf_load_filename(v[1]); tml_message *m = tml_load_filename(v[2]), *p; if (!f || !m) { fprintf(stderr, "no es pot llegir %s\n", v[2]); return 1; }
  double max = c > 4 ? atof(v[4]) : 1e9, t = 0; FILE *o = fopen(v[3], "wb"); float B[64]; tsf_set_output(f, TSF_MONO, 44100, -10.0f); tsf_set_max_voices(f, 256); tsf_channel_set_bank_preset(f, 9, 128, 0);
  unsigned int fi = 0; for (p = m; p; p = p->next) fi = p->time; double dur = fi / 1000.0 + 1.5; if (dur > max) dur = max;
  for (p = m; t < dur; t += 64.0 / 44100) {
    for (; p && p->time <= t * 1000.0; p = p->next) switch (p->type) {
      case TML_PROGRAM_CHANGE: tsf_channel_set_presetnumber(f, p->channel, p->program, p->channel == 9); break;
      case TML_NOTE_ON: tsf_channel_note_on(f, p->channel, p->key, p->velocity / 127.0f); break;
      case TML_NOTE_OFF: tsf_channel_note_off(f, p->channel, p->key); break;
      case TML_PITCH_BEND: tsf_channel_set_pitchwheel(f, p->channel, p->pitch_bend); break;
      case TML_CONTROL_CHANGE: tsf_channel_midi_control(f, p->channel, p->control, p->control_value); break;
    }
    tsf_render_float(f, B, 64, 0); fwrite(B, sizeof(float), 64, o);
  }
  fclose(o); return 0;
}
