const gm=["acoustic_grand_piano","bright_acoustic_piano","electric_grand_piano","honkytonk_piano","electric_piano_1","electric_piano_2","harpsichord","clavinet","celesta","glockenspiel","music_box","vibraphone","marimba","xylophone","tubular_bells","dulcimer","drawbar_organ","percussive_organ","rock_organ","church_organ","reed_organ","accordion","harmonica","tango_accordion","acoustic_guitar_nylon","acoustic_guitar_steel","electric_guitar_jazz","electric_guitar_clean","electric_guitar_muted","overdriven_guitar","distortion_guitar","guitar_harmonics","acoustic_bass","electric_bass_finger","electric_bass_pick","fretless_bass","slap_bass_1","slap_bass_2","synth_bass_1","synth_bass_2","violin","viola","cello","contrabass","tremolo_strings","pizzicato_strings","orchestral_harp","timpani","string_ensemble_1","string_ensemble_2","synth_strings_1","synth_strings_2","choir_aahs","voice_oohs","synth_choir","orchestra_hit","trumpet","trombone","tuba","muted_trumpet","french_horn","brass_section","synth_brass_1","synth_brass_2","soprano_sax","alto_sax","tenor_sax","baritone_sax","oboe","english_horn","bassoon","clarinet","piccolo","flute","recorder","pan_flute","blown_bottle","shakuhachi","whistle","ocarina","lead_1_square","lead_2_sawtooth","lead_3_calliope","lead_4_chiff","lead_5_charang","lead_6_voice","lead_7_fifths","lead_8_bass__lead","pad_1_new_age","pad_2_warm","pad_3_polysynth","pad_4_choir","pad_5_bowed","pad_6_metallic","pad_7_halo","pad_8_sweep","fx_1_rain","fx_2_soundtrack","fx_3_crystal","fx_4_atmosphere","fx_5_brightness","fx_6_goblins","fx_7_echoes","fx_8_scifi","sitar","banjo","shamisen","koto","kalimba","bagpipe","fiddle","shanai","tinkle_bell","agogo","steel_drums","woodblock","taiko_drum","melodic_tom","synth_drum","reverse_cymbal","guitar_fret_noise","breath_noise","seashore","bird_tweet","telephone_ring","helicopter","applause","gunshot"]
const names=gm.map(id=>id.replaceAll('_',' ').replace(/ +/g,' ').trim())
const libraries={auto:'Studio',grand:'Salamander Grand',fluid:'FluidR3 GM',kite:'Musyng Kite',basic:'Original'}
const programs={piano:0,rhodes:4,organ:17,bass:33,sub:38,strings:48,choir:52,harp:46,guitar:25,bells:10,arp:98,lead:80,pad:89,synth:90,sax:65,brass:61,'electric guitar':27,'electric bass':33,'electric piano':4,'grand piano':0,'nylon guitar':24,'steel guitar':25,'upright bass':32,'jazz guitar':26,'slap bass':36,'muted guitar':28,'warm pad':89,'synth bass':38,'string section':48,'salamander grand':0}
function voiceType(i){return i>=32&&i<40||i===43?'bass':i<=7||i>=16&&i<=20||i>=48&&i<=54||i>=88&&i<96?'chords':i>=24&&i<32||i===45||i>=104&&i<=108?'pluck':i>=8&&i<16||i===46?'arp':'melody'}
for(let [i,name] of names.entries())if(!Object.hasOwn(patches,name))patches[name]=[voiceType(i),.003,1,.75]
for(let [name,i] of Object.entries(programs))if(!Object.hasOwn(patches,name))patches[name]=[voiceType(i),.003,1,.75]
function programFor(v){
 if(Number.isInteger(v.program)&&gm[v.program])return v.program
 const a=v.name.toLowerCase().replaceAll('_',' ').trim()
 if(Object.hasOwn(programs,a))return programs[a]
 let index=names.indexOf(a);if(index>=0)return index
 return Object.keys(programs).sort((a,b)=>b.length-a.length).map(k=>a.endsWith(' '+k)?programs[k]:-1).find(i=>i>=0)??-1
}
const concert={"violin":[40,"Strings/Solo Violin/Arco Vib/",{"55":{"1":["LLVln_ArcoVib_G3_p"],"2":["LLVln_ArcoVib_G3_f"]},"57":{"1":["LLVln_ArcoVib_A3_p"],"2":["LLVln_ArcoVib_A3_f"]},"60":{"1":["LLVln_ArcoVib_C4_p"],"2":["LLVln_ArcoVib_C4_f"]},"64":{"1":["LLVln_ArcoVib_E4_p"],"2":["LLVln_ArcoVib_E4_f"]},"67":{"1":["LLVln_ArcoVib_G4_p"],"2":["LLVln_ArcoVib_G4_f"]},"69":{"1":["LLVln_ArcoVib_A4_p"],"2":["LLVln_ArcoVib_A4_f"]},"72":{"1":["LLVln_ArcoVib_C5_p"],"2":["LLVln_ArcoVib_C5_f"]},"76":{"1":["LLVln_ArcoVib_E5_p"],"2":["LLVln_ArcoVib_E5_f"]},"79":{"1":["LLVln_ArcoVib_G5_p"],"2":["LLVln_ArcoVib_G5_f"]},"81":{"1":["LLVln_ArcoVib_A5_p"],"2":["LLVln_ArcoVib_A5_f"]},"84":{"1":["LLVln_ArcoVib_C6_p"],"2":["LLVln_ArcoVib_C6_f"]},"88":{"1":["LLVln_ArcoVib_E6_p"],"2":["LLVln_ArcoVib_E6_f"]},"91":{"1":["LLVln_ArcoVib_G6_p"],"2":["LLVln_ArcoVib_G6_f"]},"93":{"1":["LLVln_ArcoVib_A6_p"],"2":["LLVln_ArcoVib_A6_f"]},"96":{"1":["LLVln_ArcoVib_C7_p"],"2":["LLVln_ArcoVib_C7_f"]}}],"viola":[41,"Strings/Viola Section/susvib/",{"48":{"1":["ViolaEns_susvib_C2_v1_1"],"2":["ViolaEns_susvib_C2_v2_1"]},"50":{"1":["ViolaEns_susvib_D2_v1_1"],"2":["ViolaEns_susvib_D2_v2_1"]},"52":{"1":["ViolaEns_susvib_E2_v1_1"],"2":["ViolaEns_susvib_E2_v2_1"]},"55":{"1":["ViolaEns_susvib_G2_v1_1"],"2":["ViolaEns_susvib_G2_v2_1"]},"59":{"1":["ViolaEns_susvib_B2_v1_1"],"2":["ViolaEns_susvib_B2_v2_1"]},"62":{"1":["ViolaEns_susvib_D3_v1_1"],"2":["ViolaEns_susvib_D3_v2_1"]},"65":{"1":["ViolaEns_susvib_F3_v1_1"],"2":["ViolaEns_susvib_F3_v2_1"]},"69":{"1":["ViolaEns_susvib_A3_v1_1"],"2":["ViolaEns_susvib_A3_v2_1"]},"72":{"1":["ViolaEns_susvib_C4_v1_1"],"2":["ViolaEns_susvib_C4_v2_1"]},"76":{"1":["ViolaEns_susvib_E4_v1_1"],"2":["ViolaEns_susvib_E4_v2_1"]},"79":{"1":["ViolaEns_susvib_G4_v1_1"],"2":["ViolaEns_susvib_G4_v2_1"]},"83":{"1":["ViolaEns_susvib_B4_v1_1"],"2":["ViolaEns_susvib_B4_v2_1"]},"86":{"1":["ViolaEns_susvib_D5_v1_1"],"2":["ViolaEns_susvib_D5_v2_1"]}}],"cello":[42,"Strings/Cello Section/susvib/",{"36":{"1":["susvib_C1_v1_1"],"3":["susvib_C1_v3_1"]},"40":{"1":["susvib_E1_v1_1","susvib_E1_v1_2"],"3":["susvib_E1_v3_1"]},"43":{"1":["susvib_G1_v1_1"],"3":["susvib_G1_v3_1"]},"47":{"1":["susvib_B1_v1_1"],"3":["susvib_B1_v3_1"]},"50":{"1":["susvib_D2_v1_1"],"3":["susvib_D2_v3_1"]},"53":{"1":["susvib_F2_v1_1"],"3":["susvib_F2_v3_1"]},"57":{"1":["susvib_A2_v1_1"],"3":["susvib_A2_v3_1"]},"60":{"1":["susvib_C3_v1_1"],"3":["susvib_C3_v3_1"]},"64":{"1":["susvib_E3_v1_1"],"3":["susvib_E3_v3_1"]},"67":{"1":["susvib_G3_v1_1"],"3":["susvib_G3_v3_1"]},"71":{"1":["susvib_B3_v1_1"],"3":["susvib_B3_v3_1"]},"74":{"1":["susvib_D4_v1_1"],"3":["susvib_D4_v3_1"]},"77":{"1":["susvib_F4_v1_1"],"3":["susvib_F4_v3_1"]}}],"contrabass":[43,"Strings/Solo Contrabass/SusNV/",{"28":{"1":["BKCtbss_SusNV_E0_v1_rr1"],"3":["BKCtbss_SusNV_E0_v3_rr1"]},"30":{"1":["BKCtbss_SusNV_F#0_v1_rr1"],"3":["BKCtbss_SusNV_F#0_v3_rr1"]},"31":{"1":["BKCtbss_SusNV_G0_v1_rr1"],"3":["BKCtbss_SusNV_G0_v3_rr1"]},"34":{"1":["BKCtbss_SusNV_A#0_v1_rr1"],"3":["BKCtbss_SusNV_A#0_v3_rr1"]},"36":{"1":["BKCtbss_SusNV_C1_v1_rr1"],"3":["BKCtbss_SusNV_C1_v3_rr1"]},"38":{"1":["BKCtbss_SusNV_D1_v1_rr1"],"3":["BKCtbss_SusNV_D1_v3_rr1"]},"40":{"1":["BKCtbss_SusNV_E1_v1_rr1"],"3":["BKCtbss_SusNV_E1_v3_rr1"]},"42":{"1":["BKCtbss_SusNV_F#1_v1_rr1"],"3":["BKCtbss_SusNV_F#1_v3_rr1"]},"44":{"1":["BKCtbss_SusNV_G#1_v1_rr1"],"3":["BKCtbss_SusNV_G#1_v3_rr1"]},"45":{"1":["BKCtbss_SusNV_A1_v1_rr1"],"3":["BKCtbss_SusNV_A1_v3_rr1"]},"49":{"1":["BKCtbss_SusNV_C#2_v1_rr1"],"3":["BKCtbss_SusNV_C#2_v3_rr1"]},"52":{"1":["BKCtbss_SusNV_E2_v1_rr1"],"3":["BKCtbss_SusNV_E2_v3_rr1"]},"56":{"1":["BKCtbss_SusNV_G#2_v1_rr1"],"3":["BKCtbss_SusNV_G#2_v3_rr1"]},"59":{"1":["BKCtbss_SusNV_B2_v1_rr1"],"3":["BKCtbss_SusNV_B2_v3_rr1"]}}],"tremolo strings":[44,"Strings/Violin Section/Trem/",{"55":{"1":["VlnEns_Trem_G2_v1"],"2":["VlnEns_Trem_G2_v2"]},"57":{"1":["VlnEns_Trem_A2_v1"],"2":["VlnEns_Trem_A2_v2"]},"59":{"1":["VlnEns_Trem_B2_v1"],"2":["VlnEns_Trem_B2_v2"]},"62":{"1":["VlnEns_Trem_D3_v1"],"2":["VlnEns_Trem_D3_v2"]},"66":{"1":["VlnEns_Trem_F#3_v1"]},"69":{"1":["VlnEns_Trem_A3_v1"],"2":["VlnEns_Trem_A3_v2"]},"72":{"1":["VlnEns_Trem_C4_v1"],"2":["VlnEns_Trem_C4_v2"]},"76":{"1":["VlnEns_Trem_E4_v1"],"2":["VlnEns_Trem_E4_v2"]},"79":{"1":["VlnEns_Trem_G4_v1"],"2":["VlnEns_Trem_G4_v2"]},"83":{"1":["VlnEns_Trem_B4_v1"],"2":["VlnEns_Trem_B4_v2"]},"86":{"1":["VlnEns_Trem_D5_v1"],"2":["VlnEns_Trem_D5_v2"]}}],"harp":[46,"Strings/Harp/",{"28":{"2":["KSHarp_E1_f"]},"31":{"1":["KSHarp_G1_mp"]},"35":{"1":["KSHarp_B1_mf"]},"38":{"1":["KSHarp_D2_mf"]},"41":{"1":["KSHarp_F2_mf"]},"45":{"1":["KSHarp_A2_mf"]},"48":{"1":["KSHarp_C3_mf"]},"52":{"1":["KSHarp_E3_mf"]},"55":{"1":["KSHarp_G3_mf"]},"59":{"1":["KSHarp_B3_mf"]},"62":{"1":["KSHarp_D4_mf"]},"65":{"1":["KSHarp_F4_mf"]},"69":{"1":["KSHarp_A4_mf"]},"72":{"1":["KSHarp_C5_mf"]},"76":{"1":["KSHarp_E5_mf"]},"79":{"1":["KSHarp_G5_mf"]},"83":{"1":["KSHarp_B5_mf"]},"86":{"1":["KSHarp_D6_mf"]},"89":{"1":["KSHarp_F6_mf"]},"93":{"1":["KSHarp_A6_mf"]},"95":{"1":["KSHarp_B6_mf"]},"98":{"2":["KSHarp_D7_f"]},"101":{"2":["KSHarp_F7_f"]}}],"strings":[48,"Strings/Violin Section/susVib/",{"55":{"1":["VlnEns_susVib_G2_v1"],"2":["VlnEns_susVib_G2_v2"]},"57":{"1":["VlnEns_susVib_A2_v1"],"2":["VlnEns_susVib_A2_v2"]},"59":{"1":["VlnEns_susVib_B2_v1"],"2":["VlnEns_susVib_B2_v2"]},"62":{"1":["VlnEns_susVib_D3_v1"],"2":["VlnEns_susVib_D3_v2"]},"66":{"1":["VlnEns_susVib_F#3_v1"],"2":["VlnEns_susVib_F#3_v2"]},"69":{"1":["VlnEns_susVib_A3_v1"],"2":["VlnEns_susVib_A3_v2"]},"72":{"1":["VlnEns_susVib_C4_v1"],"2":["VlnEns_susVib_C4_v2"]},"76":{"1":["VlnEns_susVib_E4_v1"],"2":["VlnEns_susVib_E4_v2"]},"79":{"1":["VlnEns_susVib_G4_v1"],"2":["VlnEns_susVib_G4_v2"]},"83":{"1":["VlnEns_susVib_B4_v1"],"2":["VlnEns_susVib_B4_v2"]},"86":{"1":["VlnEns_susVib_D5_v1"],"2":["VlnEns_susVib_D5_v2"]}}],"trumpet":[56,"Brass/Trumpet/sus/",{"53":{"1":["Sum_SHTrumpet_sus_F2_v1_rr1"],"3":["Sum_SHTrumpet_sus_F2_v3_rr1"]},"57":{"1":["Sum_SHTrumpet_sus_A2_v1_rr1"],"3":["Sum_SHTrumpet_sus_A2_v3_rr1"]},"60":{"1":["Sum_SHTrumpet_sus_C3_v1_rr1"],"3":["Sum_SHTrumpet_sus_C3_v3_rr1"]},"63":{"1":["Sum_SHTrumpet_sus_D#3_v1_rr1"],"3":["Sum_SHTrumpet_sus_D#3_v3_rr1"]},"67":{"1":["Sum_SHTrumpet_sus_G3_v1_rr1"],"3":["Sum_SHTrumpet_sus_G3_v3_rr1"]},"70":{"1":["Sum_SHTrumpet_sus_A#3_v1_rr1"],"3":["Sum_SHTrumpet_sus_A#3_v3_rr1"]},"74":{"1":["Sum_SHTrumpet_sus_D4_v1_rr1"],"3":["Sum_SHTrumpet_sus_D4_v3_rr1"]},"77":{"1":["Sum_SHTrumpet_sus_F4_v1_rr1"],"3":["Sum_SHTrumpet_sus_F4_v3_rr1"]},"81":{"1":["Sum_SHTrumpet_sus_A4_v1_rr1"],"3":["Sum_SHTrumpet_sus_A4_v3_rr1"]},"84":{"1":["Sum_SHTrumpet_sus_C5_v1_rr1"],"3":["Sum_SHTrumpet_sus_C5_v3_rr1"]}}],"trombone":[57,"Brass/Tenor Trombone/sus/",{"34":{"1":["tenortbn_sus_A#0_v1_1"],"2":["tenortbn_sus_A#0_v2_1"]},"37":{"1":["tenortbn_sus_C#1_v1_1"],"2":["tenortbn_sus_C#1_v2_1"]},"39":{"1":["tenortbn_sus_D#1_v1_1"],"2":["tenortbn_sus_D#1_v2_1"],"3":["tenortbn_sus_D#1_v3_1"]},"41":{"1":["tenortbn_sus_F1_v1_1"],"2":["tenortbn_sus_F1_v2_1"],"3":["tenortbn_sus_F1_v3_1"]},"46":{"1":["tenortbn_sus_A#1_v1_1"],"2":["tenortbn_sus_A#1_v2_1"],"3":["tenortbn_sus_A#1_v3_1"]},"50":{"1":["tenortbn_sus_D2_v1_1"],"2":["tenortbn_sus_D2_v2_1"],"3":["tenortbn_sus_D2_v3_1"]},"53":{"1":["tenortbn_sus_F2_v1_1"],"2":["tenortbn_sus_F2_v2_1"],"3":["tenortbn_sus_F2_v3_1"]},"60":{"1":["tenortbn_sus_C3_v1_1"],"2":["tenortbn_sus_C3_v2_1"],"3":["tenortbn_sus_C3_v3_1"]},"61":{"1":["tenortbn_sus_C#3_v1_1"],"2":["tenortbn_sus_C#3_v2_1"],"3":["tenortbn_sus_C#3_v3_1"]},"63":{"1":["tenortbn_sus_D#3_v1_1"],"2":["tenortbn_sus_D#3_v2_1"],"3":["tenortbn_sus_D#3_v3_1"]},"65":{"1":["tenortbn_sus_F3_v1_1"],"2":["tenortbn_sus_F3_v2_1"],"3":["tenortbn_sus_F3_v3_1"]}}],"tuba":[58,"Brass/Tuba/sus/",{"29":{"1":["Tuba3_sus_F0_v1_rr1_Mid"]},"34":{"1":["Tuba3_sus_A#0_v1_rr1_Mid"],"2":["Tuba3_sus_A#0_v2_rr1_Mid"],"3":["Tuba3_sus_A#0_v3_rr1_Mid"]},"39":{"1":["Tuba3_sus_D#1_v1_rr1_Mid"],"2":["Tuba3_sus_D#1_v2_rr1_Mid"],"3":["Tuba3_sus_D#1_v3_rr1_Mid"]},"41":{"1":["Tuba3_sus_F1_v1_rr1_Mid"],"2":["Tuba3_sus_F1_v2_rr1_Mid"],"3":["Tuba3_sus_F1_v3_rr1_Mid"]},"46":{"1":["Tuba3_sus_A#1_v1_rr1_Mid"],"2":["Tuba3_sus_A#1_v2_rr1_Mid"],"3":["Tuba3_sus_A#1_v3_rr1_Mid"]},"50":{"1":["Tuba3_sus_D2_v1_rr1_Mid"],"2":["Tuba3_sus_D2_v2_rr1_Mid"],"3":["Tuba3_sus_D2_v3_rr1_Mid"]},"53":{"1":["Tuba3_sus_F2_v1_rr1_Mid"],"2":["Tuba3_sus_F2_v2_rr1_Mid"],"3":["Tuba3_sus_F2_v3_rr1_Mid"]},"58":{"1":["Tuba3_sus_A#2_v1_rr1_Mid"],"2":["Tuba3_sus_A#2_v2_rr1_Mid"],"3":["Tuba3_sus_A#2_v3_rr1_Mid"]},"62":{"1":["Tuba3_sus_D3_v1_rr1_Mid"]}}],"french horn":[60,"Brass/F Horn/sus/",{"33":{"1":["MOHorn_sus_A0_v1_1"]},"36":{"1":["MOHorn_sus_C1_v1_1"],"2":["MOHorn_sus_C1_v2_1"],"3":["MOHorn_sus_C1_v3_1"]},"39":{"1":["MOHorn_sus_D#1_v1_1"],"2":["MOHorn_sus_D#1_v2_1"],"3":["MOHorn_sus_D#1_v3_1"]},"43":{"1":["MOHorn_sus_G1_v1_1"],"2":["MOHorn_sus_G1_v2_1"],"3":["MOHorn_sus_G1_v3_1"]},"46":{"1":["MOHorn_sus_A#1_v1_1"],"2":["MOHorn_sus_A#1_v2_1"],"3":["MOHorn_sus_A#1_v3_1"]},"50":{"1":["MOHorn_sus_D2_v1_1"],"2":["MOHorn_sus_D2_v2_1"],"3":["MOHorn_sus_D2_v3_1"],"4":["MOHorn_sus_D2_v4_1"]},"53":{"1":["MOHorn_sus_F2_v1_1"],"2":["MOHorn_sus_F2_v2_1"],"3":["MOHorn_sus_F2_v3_1"]},"57":{"1":["MOHorn_sus_A2_v1_1"],"2":["MOHorn_sus_A2_v2_1"],"3":["MOHorn_sus_A2_v3_1"]},"60":{"1":["MOHorn_sus_C3_v1_1"],"2":["MOHorn_sus_C3_v2_1"],"3":["MOHorn_sus_C3_v3_1"],"4":["MOHorn_sus_C3_v4_1"]},"74":{"1":["MOHorn_sus_D4_v1_1"]},"77":{"1":["MOHorn_sus_F4_v1_1"]}}],"clarinet":[71,"Woodwinds/Clarinet/susLong/",{"50":{"1":["DCClar_susLong_D2_v1_rr1_sum"],"2":["DCClar_susLong_D2_v2_rr1_sum"],"3":["DCClar_susLong_D2_v3_rr1_sum"]},"53":{"1":["DCClar_susLong_F2_v1_rr1_sum"],"2":["DCClar_susLong_F2_v2_rr1_sum"],"3":["DCClar_susLong_F2_v3_rr1_sum"]},"58":{"1":["DCClar_susLong_A#2_v1_rr1_sum"],"2":["DCClar_susLong_A#2_v2_rr1_sum"],"3":["DCClar_susLong_A#2_v3_rr1_sum"]},"62":{"1":["DCClar_susLong_D3_v1_rr1_sum"],"2":["DCClar_susLong_D3_v2_rr1_sum"],"3":["DCClar_susLong_D3_v3_rr1_sum"]},"65":{"1":["DCClar_susLong_F3_v1_rr1_sum"],"2":["DCClar_susLong_F3_v2_rr1_sum"],"3":["DCClar_susLong_F3_v3_rr1_sum"]},"70":{"1":["DCClar_susLong_A#3_v1_rr1_sum"],"2":["DCClar_susLong_A#3_v2_rr1_sum"],"3":["DCClar_susLong_A#3_v3_rr1_sum"]},"74":{"1":["DCClar_susLong_D4_v1_rr1_sum"],"2":["DCClar_susLong_D4_v2_rr1_sum"],"3":["DCClar_susLong_D4_v3_rr1_sum"]},"77":{"1":["DCClar_susLong_F4_v1_rr1_sum"],"2":["DCClar_susLong_F4_v2_rr1_sum"],"3":["DCClar_susLong_F4_v3_rr1_sum"]},"82":{"1":["DCClar_susLong_A#4_v1_rr1_sum"],"2":["DCClar_susLong_A#4_v2_rr1_sum"],"3":["DCClar_susLong_A#4_v3_rr1_sum"]},"86":{"1":["DCClar_susLong_D5_v1_rr1_sum"],"2":["DCClar_susLong_D5_v2_rr1_sum"],"3":["DCClar_susLong_D5_v3_rr1_sum"]},"90":{"1":["DCClar_susLong_F#5_v1_rr1_sum"],"2":["DCClar_susLong_F#5_v2_rr1_sum"],"3":["DCClar_susLong_F#5_v3_rr1_sum"]}}],"flute":[73,"Woodwinds/Flute/susvib/",{"60":{"1":["LDFlute_susvib_C3_v1_1"]},"64":{"1":["LDFlute_susvib_E3_v1_1"]},"69":{"1":["LDFlute_susvib_A3_v1_1"]},"72":{"1":["LDFlute_susvib_C4_v1_1","LDFlute_susvib_C4_v1_2"]},"76":{"1":["LDFlute_susvib_E4_v1_1","LDFlute_susvib_E4_v1_2"]},"81":{"1":["LDFlute_susvib_A4_v1_1"]},"84":{"1":["LDFlute_susvib_C5_v1_1"]},"88":{"1":["LDFlute_susvib_E5_v1_1","LDFlute_susvib_E5_v1_2"]},"93":{"1":["LDFlute_susvib_A5_v1_1"]},"96":{"1":["LDFlute_susvib_C6_v1_1"]}}],"spiccato violins":[48,"Strings/Violin Section/Spic/",{"55":{"1":["VlnEns_Spic_G2_v1_rr1","VlnEns_Spic_G2_v1_rr2"],"2":["VlnEns_Spic_G2_v2_rr1","VlnEns_Spic_G2_v2_rr2"]},"57":{"1":["VlnEns_Spic_A2_v1_rr1","VlnEns_Spic_A2_v1_rr2"],"2":["VlnEns_Spic_A2_v2_rr1","VlnEns_Spic_A2_v2_rr2"]},"59":{"1":["VlnEns_Spic_B2_v1_rr1","VlnEns_Spic_B2_v1_rr2"],"2":["VlnEns_Spic_B2_v2_rr1","VlnEns_Spic_B2_v2_rr2"]},"62":{"1":["VlnEns_Spic_D3_v1_rr1","VlnEns_Spic_D3_v1_rr2"],"2":["VlnEns_Spic_D3_v2_rr1","VlnEns_Spic_D3_v2_rr2"]},"66":{"1":["VlnEns_Spic_F#3_v1_rr1","VlnEns_Spic_F#3_v1_rr2"],"2":["VlnEns_Spic_F#3_v2_rr1","VlnEns_Spic_F#3_v2_rr2"]},"69":{"1":["VlnEns_Spic_A3_v1_rr1","VlnEns_Spic_A3_v1_rr2"],"2":["VlnEns_Spic_A3_v2_rr1","VlnEns_Spic_A3_v2_rr2"]},"72":{"1":["VlnEns_Spic_C4_v1_rr1","VlnEns_Spic_C4_v1_rr2"],"2":["VlnEns_Spic_C4_v2_rr1","VlnEns_Spic_C4_v2_rr2"]},"76":{"1":["VlnEns_Spic_E4_v1_rr1","VlnEns_Spic_E4_v1_rr2"],"2":["VlnEns_Spic_E4_v2_rr1","VlnEns_Spic_E4_v2_rr2"]},"79":{"1":["VlnEns_Spic_G4_v1_rr1","VlnEns_Spic_G4_v1_rr2"],"2":["VlnEns_Spic_G4_v2_rr1","VlnEns_Spic_G4_v2_rr2"]},"83":{"1":["VlnEns_Spic_B4_v1_rr1","VlnEns_Spic_B4_v1_rr2"],"2":["VlnEns_Spic_B4_v2_rr1","VlnEns_Spic_B4_v2_rr2"]},"86":{"1":["VlnEns_Spic_D5_v1_rr1","VlnEns_Spic_D5_v1_rr2"],"2":["VlnEns_Spic_D5_v2_rr1","VlnEns_Spic_D5_v2_rr2"]}}],"spiccato cellos":[42,"Strings/Cello Section/spic/",{"36":{"1":["spic_C1_v1_RR1","spic_C1_v1_RR2"],"2":["spic_C1_v2_RR1","spic_C1_v2_RR2"]},"40":{"1":["spic_E1_v1_RR1","spic_E1_v1_RR2"],"2":["spic_E1_v2_RR1","spic_E1_v2_RR2"]},"43":{"1":["spic_G1_v1_RR1","spic_G1_v1_RR2"],"2":["spic_G1_v2_RR1","spic_G1_v2_RR2"]},"47":{"1":["spic_B1_v1_RR1","spic_B1_v1_RR2"],"2":["spic_B1_v2_RR1","spic_B1_v2_RR2"]},"50":{"1":["spic_D2_v1_RR1","spic_D2_v1_RR2"],"2":["spic_D2_v2_RR1","spic_D2_v2_RR2"]},"53":{"1":["spic_F2_v1_RR1","spic_F2_v1_RR2"],"2":["spic_F2_v2_RR1","spic_F2_v2_RR2"]},"57":{"1":["spic_A2_v1_RR1","spic_A2_v1_RR2"],"2":["spic_A2_v2_RR1","spic_A2_v2_RR2"]},"60":{"1":["spic_C3_v1_RR1","spic_C3_v1_RR2"],"2":["spic_C3_v2_RR1","spic_C3_v2_RR2"]},"64":{"1":["spic_E3_v1_RR1","spic_E3_v1_RR2"],"2":["spic_E3_v2_RR1","spic_E3_v2_RR2"]},"67":{"1":["spic_G3_v1_RR1","spic_G3_v1_RR2"],"2":["spic_G3_v2_RR1","spic_G3_v2_RR2"]},"71":{"1":["spic_B3_v1_RR1","spic_B3_v1_RR2"],"2":["spic_B3_v2_RR1","spic_B3_v2_RR2"]},"74":{"1":["spic_D4_v1_RR1","spic_D4_v1_RR2"],"2":["spic_D4_v2_RR1","spic_D4_v2_RR2"]},"77":{"1":["spic_F4_v1_RR1","spic_F4_v1_RR2"],"2":["spic_F4_v2_RR1","spic_F4_v2_RR2"]}}],"glockenspiel":[9,"Percussion/Glock/",{"67":{"1":["glock_medium_G4"]},"72":{"1":["glock_medium_C5"]},"79":{"1":["glock_medium_G5"]},"84":{"1":["glock_medium_C6"]},"91":{"1":["glock_medium_G6"]},"96":{"1":["glock_medium_C7"]}}],"concert bass drum":[36,"Percussion/",{"36":{"1":["BDrumNewhit_v1_rr1_Sum","BDrumNewhit_v1_rr2_Sum"],"2":["BDrumNewhit_v2_rr1_Sum","BDrumNewhit_v2_rr2_Sum"],"3":["BDrumNewhit_v3_rr1_Sum","BDrumNewhit_v3_rr2_Sum"],"4":["BDrumNewhit_v4_rr1_Sum","BDrumNewhit_v4_rr2_Sum"],"5":["BDrumNewhit_v5_rr1_Sum","BDrumNewhit_v5_rr2_Sum"],"6":["BDrumNewhit_v6_rr1_Sum","BDrumNewhit_v6_rr2_Sum"],"7":["BDrumNewhit_v7_rr1_Sum","BDrumNewhit_v7_rr2_Sum"]}}],"concert snare":[38,"Percussion/",{"38":{"1":["Snare2-HitSN_v1_rr1_Sum","Snare2-HitSN_v1_rr2_Sum"],"2":["Snare2-HitSN_v3_rr1_Sum","Snare2-HitSN_v3_rr2_Sum"],"3":["Snare2-HitSN_v5_rr1_Sum","Snare2-HitSN_v5_rr2_Sum"],"4":["Snare2-HitSN_v7_rr1_Sum","Snare2-HitSN_v7_rr2_Sum"],"5":["Snare2-HitSN_v9_rr1_Sum","Snare2-HitSN_v9_rr2_Sum"]}}]}
const concertNames=Object.keys(concert)
const concertModes={'spiccato violins':'arp','spiccato cellos':'bass','concert bass drum':'kick','concert snare':'snare','tuba':'bass','trombone':'bass','tremolo strings':'chords'}
for(let [name,mode] of Object.entries(concertModes))patches[name]=[mode,.002,2,.9]
const localConcert=new Map()
function concertName(v){
 if(Object.hasOwn(concert,v.name))return v.name
 if(v.sung&&Object.hasOwn(concert,v.timbre||'')&&concert[v.timbre][0]===programFor(v))return v.timbre
 return concertNames.find(name=>!name.startsWith('concert ')&&concert[name][0]===programFor(v))
}
function expression(v,e){
 let varied=Math.sin((v.seed||0)+e.m*3.75+(e.t||0)*2.7)
 return clamp(Math.round(e.g*(v.mode==='chords'?166:106)*(1+.09*varied)),1,127)
}
function concertNote(v,e,vel){
 let name=concertName(v),[,folder,regions]=concert[name],drum=name.startsWith('concert ')
 let root=Object.keys(regions).map(Number).reduce((a,b)=>Math.abs(e.m-a)<=Math.abs(e.m-b)?a:b)
 let layers=Object.values(regions[root]),pool=layers[Math.floor((vel-1)*layers.length/127)]
 let index=Math.abs(Math.floor((e.t||0)/(name==='concert snare'?8:name==='concert bass drum'?4:2))+(v.seed||0))%pool.length
 let path=folder+pool[index]+'.wav',uri=path.split('/').map(encodeURIComponent).join('/')
 return {id:'vsco:'+path,path,root:drum?e.m-v.shift:root,urls:['https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'+uri,'https://cdn.jsdelivr.net/gh/sgossner/VSCO-2-CE@master/'+uri]}
}
function sourceFor(v){
 if(v.mode==='voice'||v.harmonics)return ''
 if(v.library==='sf2')return 'sf2'
 if((!v.library||v.library==='auto'||v.library==='concert')&&concertName(v))return 'concert'
 let p=programFor(v)
 if(p<0||v.library==='basic'||(!v.library&&['kick','snare','hat','texture'].includes(v.mode)))return ''
 if(v.library==='kite'||v.library==='fluid')return v.library
 if(p===61&&typeof windBank!=='undefined')return ''
 return p===0?'grand':'fluid'
}
const localBanks=new Map(),samples=new Map(),inflight=new Map(),missing=new Map()
let sampleBytes=0,loadSerial=0,activeKeys=new Set()
function readFont(data){
 const view=new DataView(data),u=i=>view.getUint16(i,true),h=i=>view.getInt16(i,true),d=i=>view.getUint32(i,true),str=(i,n)=>String.fromCharCode(...new Uint8Array(data,i,n)).split('\0')[0].trim(),chunks={}
 if(str(0,4)!=='RIFF'||str(8,4)!=='sfbk')throw Error('Choose an uncompressed .sf2 SoundFont.')
 function walk(start,end,depth){
 for(let i=start;i+8<=end;){let name=str(i,4),l=d(i+4),a=i+8,b=a+l
 if(b>end)throw Error('Truncated SoundFont.')
 if(name==='LIST'&&depth<2)walk(a+4,b,depth+1);else chunks[name]=[a,l]
 i=b+(l%2)}
 }
 walk(12,data.byteLength,0)
 function rows(name,w){let [offset,len]=chunks[name]||[];if(!len||len%w||len/w>65536)throw Error('Unsupported SoundFont table.');return Array.from({length:len/w},(_,i)=>offset+i*w)}
 let ph=rows('phdr',38),ins=rows('inst',22),ib=rows('ibag',4),pb=rows('pbag',4),ig=rows('igen',4),pg=rows('pgen',4),sh=rows('shdr',46)
 let [off,len]=chunks.smpl,pcm=new Int16Array(data,off,len/2)
 if(str(off,4)==='OggS')throw Error('Compressed SF3 samples are unsupported.')
 function zones(rows,index,field,bags,gens,op){
 if(!rows[index+1])return []
 let output=[],base={}
 for(let j=u(rows[index]+field);j<u(rows[index+1]+field);j++){
 if(!bags[j+1])throw Error('Invalid zone.')
 let z={...base}
 for(let k=u(bags[j]);k<u(bags[j+1]);k++){if(!gens[k])throw Error('Invalid generator.');let tag=u(gens[k]);z[tag]=tag===op?u(gens[k]+2):h(gens[k]+2)}
 if(z[op]===undefined)base=z;else output.push(z)
 }
 return output
 }
 let presets=ph.slice(0,-1).map((p,i)=>({id:i,name:str(p,20),bank:u(p+22),program:u(p+20)}))
 function locate(index,m,vel){
 let regions=[],fits=z=>[43,44].every((id,i)=>{let a=z[id]??32512,b=i?vel:m;return b>=(a&255)&&b<=(a>>8&255)})
 for(let p of zones(ph,index,24,pb,pg,41)){
 if(!fits(p))continue
 for(let z of zones(ins,p[41],20,ib,ig,53)){
 if(!fits(z)||!sh[z[53]+1])continue
 let a=sh[z[53]],sum=i=>(z[i]||0)+(p[i]||0),start=d(a+20)+sum(0)+32768*sum(4),end=d(a+24)+sum(1)+32768*sum(12),rate=d(a+36),root=z[58]??view.getUint8(a+40)
 if(start<0||end>pcm.length||end<=start+3||rate<4000||rate>192000||root>127)continue
 let lo=d(a+28)+sum(2)+32768*sum(45)-start,hi=d(a+32)+sum(3)+32768*sum(50)-start
 regions.push({left:pcm.subarray(start,end),rate,root:root-sum(51)-(sum(52)+view.getInt8(a+41))/100,scale:10**(-clamp(sum(48),0,960)/200)/32768,pan:clamp(sum(17)/500,-1,1),loop:(z[54]&1)&&lo>=0&&hi>lo+3&&hi<=end-start?[lo,hi]:null})
 if(regions.length>=6)return regions
 }}
 return regions
 }
 return {presets,locate}
}
function spec(v,e){
 let lib=sourceFor(v),m=clamp(Math.round(e.m),21,108),vel=clamp(Math.round(e.g*(v.mode==='chords'?168:107)),1,127)
 if(lib==='sf2')return {id:'sf2',m,vel}
 if(lib==='concert'){
 const emphasis=isBrass(v)?((v.bite??.54)-.54)*45:0
 return concertNote(v,e,clamp(Math.round(expression(v,e)+emphasis),1,127))
 }
 if(lib==='grand'){
 let k=Math.round(m/3)*3,layer=Math.ceil(expression(v,e)/8)
 const stem=['C','D%23','F%23','A'][k%12/3]+(Math.floor(k/12)-1)
 let path='@audio-samples/piano-mp3-velocity'+layer+'@1.0.5/audio/'+stem+'v'+layer+'.mp3'
 return {id:'grand:'+k+':'+layer,root:k,urls:['https://cdn.jsdelivr.net/npm/'+path,'https://unpkg.com/'+path,'https://tonejs.github.io/audio/salamander/'+stem.replace('%23','s')+'.mp3']}
 }
 let instrument=gm[programFor(v)],font=lib==='kite'?'MusyngKite':'FluidR3_GM',note='C Db D Eb E F Gb G Ab A Bb B'.split(' ')[m%12]+(Math.floor(m/12)-1)
 let path=font+'/'+instrument+'-mp3/'+note+'.mp3'
 return {id:path,root:m,urls:['https://gleitz.github.io/midi-js-soundfonts/'+path,'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/'+path]}
}
async function fetchNote(q){
 if(samples.has(q.id))return true
 if(inflight.has(q.id))return inflight.get(q.id)
 if(Date.now()-(missing.get(q.id)||0)<30000)return false
 let job=(async()=>{
 const local=q.path&&localConcert.get(q.path)
 for(let url of local?[null,...q.urls]:q.urls){
 let controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8500)
 try{
 let r=url===null?local:await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'force-cache'})
 if(url!==null&&!r.ok)continue
 let b=await audio.decodeAudioData(await r.arrayBuffer()),length=Math.min(b.length,Math.round(b.sampleRate*7))
 let left=b.getChannelData(0).slice(0,length),right=b.numberOfChannels>1?b.getChannelData(1).slice(0,length):null
 let peak=0;for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right?.[i]||0))
 if(peak<.0001)continue
 if(q.path){
 // Preserve the breath or bow attack, trimming only the quiet lead-in.
 let cut=0
 while(cut<Math.min(length-2,b.sampleRate*.24)&&Math.max(Math.abs(left[cut]),Math.abs(right?.[cut]||0))<peak*.012)cut++
 cut=Math.max(0,cut-Math.round(b.sampleRate*.008))
 left=left.slice(cut);if(right)right=right.slice(cut)
 }
 let bytes=left.byteLength+(right?.byteLength||0)
 samples.set(q.id,{left,right,rate:b.sampleRate,root:q.root,scale:q.path?Math.min(15,.8/peak**.86):Math.min(12,.83/peak),pan:0,bytes})
 sampleBytes+=bytes
 if(sampleBytes>155e6)for(let [id,a] of samples){if(!activeKeys.has(id)&&q.id!==id){sampleBytes-=a.bytes;samples.delete(id)}if(sampleBytes<120e6)break}
 return true
 }catch{}finally{clearTimeout(timeout)}
 }
 missing.set(q.id,Date.now());return false
 })()
 inflight.set(q.id,job)
 try{return await job}finally{inflight.delete(q.id)}
}
function requests(n){
 let req=new Map()
 for(let v of n.sounds)if(sourceFor(v)&&sourceFor(v)!=='sf2')for(let e of score(n,v)){let q=spec(v,e);req.set(q.id,q)}
 return [...req.values()]
}
async function preload(n,update=()=>{},valid=()=>true){
 let todo=requests(n).filter(q=>!samples.has(q.id)),i=0,done=0,failed=0
 if(!todo.length)return 0
 update(0,todo.length)
 await Promise.all(Array.from({length:Math.min(6,todo.length)},async()=>{
 while(valid()&&i<todo.length){if(!await fetchNote(todo[i++]))failed++;if(valid())update(++done,todo.length)}
 }))
 return failed
}
// Native SoundFont PCM. Keep authored tuning and loop bounds, including very
// short single-cycle sustains. Cache the typed arrays for Web Audio reuse.
const windCache=new Map()
const isBrass=v=>{const p=programFor(v);return p>=56&&p<=61&&!['kick','snare','hat','voice','texture'].includes(v.mode)}
function windSample(id){
 if(windCache.has(id))return windCache.get(id)
 const {pcm,rate,loop,root,pan}=windBank.audio[id]
 const raw=atob(pcm),left=new Float32Array(raw.length/2)
 let sum=0,peak=0
 for(let i=0;i<left.length;i++){
 const word=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8)
 const value=(word<<16>>16)/32768
 left[i]=value;sum+=value*value;peak=Math.max(peak,Math.abs(value))
 }
 const scale=Math.min(.91/Math.max(.001,peak),.209/Math.max(.001,Math.sqrt(sum/left.length)))
 const zone={left,rate,loop,root,pan,scale}
 windCache.set(id,zone);return zone
}
function windParts(v,e){
 if(typeof windBank==='undefined'||v.harmonics||v.oneShot||['sf2'].includes(v.library))return null
 const program=programFor(v)
 if(!windBank.zones[program])return null
 const vel=expression(v,e),m=Math.round(e.m)
 const mix=program===61?[[56,.89,-.24,0,-3],[60,.78,.26,.015,4],[57,.53,.07,.009,0]]:[[program,1,0,0,0]]
 const parts=[]
 for(const [p,weight,spread,delay,cents] of mix){
 const zones=windBank.zones[p][vel<53?0:vel<90?1:2]
 const ids=(zones.find(([top])=>m<=top)||zones.at(-1))[1]
 const takes=ids.map(windSample)
 // Favor takes close to their original pitch when a preset has layered zones.
 const best=Math.min(...takes.map(a=>Math.abs(a.root-m)))
 const selected=takes.filter(a=>Math.abs(a.root-m)<=best+4).slice(0,2)
 for(const a of selected)parts.push({...a,root:a.root-cents/100,pan:clamp(spread+a.pan,-1,1),delay,
 scale:a.scale*weight/Math.sqrt(selected.length)})
 }
 return parts
}
function instrumentParts(v,e){
 const lib=sourceFor(v)
 if(lib){
 const q=spec(v,e)
 if(lib==='sf2')return localBanks.get(v.bank)?.locate(v.preset,q.m,q.vel)
 if(samples.has(q.id))return [samples.get(q.id)]
 if(lib==='concert'){
 const [,prefix,regions]=concert[concertName(v)]
 const pool=Object.values(regions[q.root]).flat()
 const sibling=pool.map(x=>samples.get('vsco:'+prefix+x+'.wav')).find(Boolean)
 if(sibling)return [sibling]
 // Use the nearest already-loaded concert note only inside a minor third.
 const near=Object.keys(regions).map(Number).filter(k=>Math.abs(k-e.m)<=3).sort((a,b)=>Math.abs(a-e.m)-Math.abs(b-e.m))
 if(!concertName(v).startsWith('concert '))for(const root of near){
 const picked=Object.values(regions[root]).flat().map(x=>samples.get('vsco:'+prefix+x+'.wav')).find(Boolean)
 if(picked)return [picked]
 }
 }
 }
 return windParts(v,e)
}
function brassShape(v,e,seconds){
 if(!isBrass(v)||v.harmonics||v.oneShot||v.library==='sf2')return null
 const p=programFor(v),warm=p===60||p===58,bright=p===56||p===59
 const variation=Math.sin(v.seed+e.t*3.79+e.m*1.07)
 const bite=clamp(v.bite??.54,0,1),human=v.feel??.65
 const force=clamp(.58*e.g+.42*bite,0,1)
 const cutoff=(warm?5000:bright?9900:7800)*(.3+.93*force**1.6)*(.6+.55*v.shine)
 return {
  attack:Math.min(seconds*.32,Math.max(.003,v.attack,(warm?.043:.022)*(1.46-force+.16*variation))),
  release:v.release??(warm?.195:.13),cutoff,settle:cutoff*(.51+.33*force),
  scoop:-(5+human*(14+7*variation))*(seconds<.14?.35:1),
  vibrato:human*(6.6+variation*2),hz:5.15+.37*variation,
  accent:1+.15*bite,body:.76+.14*force,swell:.12*human
 }
}
function realPart(n,v){
 let lib=sourceFor(v)
 if(!lib&&!(typeof windBank!=='undefined'&&windBank.zones[programFor(v)]&&!v.harmonics))return null
 let list=score(n,v),events=[]
 for(let e of list){
 let parts=instrumentParts(v,e)
 if(!parts?.[0])return null
 events.push([e,parts])
 }
 const u=15/n.bpm,N=Math.round(span(n)*u*SR),left=new Float32Array(N),right=new Float32Array(N)
 let chordal=v.mode==='chords',bass=v.mode==='bass',piano=lib==='grand',orchestra=lib==='concert'
 let patch=orchestra?concertName(v):'',drum=patch.startsWith('concert '),short=patch.startsWith('spiccato'),ring=drum||short||v.oneShot
 for(let [e,parts] of events)for(let a of parts){
 let speed=a.rate/SR*(v.oneShot?1:2**(((drum?v.shift:e.m-a.root))/12))
 let shape=brassShape(v,e,e.d*u)
 let jitter=Math.sin(v.seed+e.t*7.12+e.m*1.2),start=Math.max(0,Math.round(SR*(e.t*u+.003*jitter+(a.delay||0))))
 const attack=shape?shape.attack*SR:Math.max(12,Math.min(orchestra?.004:piano?.001:.18,v.attack)*SR),hold=ring?Math.min(N,a.left.length/speed):Math.max(.025,e.d*u)*SR,tail=shape?shape.release*SR:(orchestra?.36:bass?.08:piano?.55:chordal?.24:.14)*SR
 let level=(shape?.32:drum?.62:chordal?.34:bass?.41:.235)*v.gain*e.g*(1+.05*jitter)*a.scale/Math.sqrt(parts.length)
 let l=level*Math.sqrt(1-a.pan),r=level*Math.sqrt(1+a.pan),L=a.left,R=a.right||L,lp=0,rp=0,filter=orchestra?1:clamp(.42+v.shine*.8,.2,1)
 for(let j=0,p=0;j<hold+tail;j++,p+=speed){
 if(a.loop&&p>=a.loop[1])p=a.loop[0]+(p-a.loop[0])%(a.loop[1]-a.loop[0])
 if(p>=L.length-1)break
 let t=Math.floor(p),frac=p-t,env=Math.min(1,j/attack,(L.length-1-p)/64)*Math.max(0,1-Math.max(0,j-hold)/tail)**2
 if(shape){
 const sec=j/SR,portion=Math.min(1,j/hold)
 const bend=shape.scoop*Math.exp(-sec*34)+shape.vibrato*Math.sin(TAU*shape.hz*sec)*clamp((sec-.16)*3,0,1)
 p+=speed*(2**(bend/1200)-1)
 const tone=shape.settle+(shape.cutoff-shape.settle)*Math.exp(-sec*7)
 filter=1-Math.exp(-TAU*tone/SR)
 env*=shape.body+(shape.accent-shape.body)*Math.exp(-sec*14)+shape.swell*Math.sin(Math.PI*portion)
 }
 lp+=filter*(L[t]+(L[t+1]-L[t])*frac-lp);rp+=filter*(R[t]+(R[t+1]-R[t])*frac-rp)
 let k=(start+j)%N;left[k]+=lp*l*env;right[k]+=rp*r*env
 }}
 if(v.rotary&&programFor(v)===17)for(let j=0;j<N;j++){let a=Math.sin(TAU*j*Math.round(N/SR*5.1)/N);left[j]*=1+.19*a;right[j]*=1-.19*a}
 if(v.phaser&&programFor(v)===17){
 let x=[0,0,0,0],y=[0,0,0,0]
 for(let i=0;i<N;i++){let c=.54+.31*Math.sin(TAU*3*i/N),l=left[i],r=right[i];for(let k=0;k<4;k++){let a=x[k]-c*l,b=y[k]-c*r;x[k]=l+c*a;y[k]=r+c*b;l=a;r=b}left[i]=.82*left[i]+.38*l;right[i]=.82*right[i]+.38*r}
 }
 left.right=right;return left
}
function swapSound(n,i,v){
 const old=n.sounds[i]
 // Keep the performance and its future chord/tempo edits independent of the chosen sound.
 Object.assign(v,{sung:old.sung,mode:old.mode,notes:old.notes,seed:old.seed,skip:old.skip.slice(),gain:old.gain,shift:old.shift,density:old.density,live:old.live,patternName:old.patternName||old.name})
 n.sounds[i]=v;n.focus=v.name
}
function organFX(v,a){
 if(programFor(v)!==17)return
 const off=/\b(remove|without|disable|off|dry|no|lose|stop)\b/.test(a)
 if(/leslie|lesley|rotary|dry/.test(a))v.rotary=!off
 if(/phaser|phasing|dry/.test(a))v.phaser=!off
}
function spokenSwap(state,phrase){
 const a=normalize(phrase),words=[...a.matchAll(pattern)]
 if(!state.sounds.length||!words.length||words.length>2||!(/^(?:please )?(change|swap|replace|switch|turn)\b/.test(a)&&/\b(into|to|for|with)\b/.test(a)))return null
 let from=words.length===2?(aliases[words[0][0]]||words[0][0]):state.focus
 let to=aliases[words.at(-1)[0]]||words.at(-1)[0]
 let i=state.sounds.findLastIndex(v=>v.name===from||from==='piano'&&programFor(v)===0)
 if(i<0||state.sounds[i].mode==='voice'||!Object.hasOwn(patches,to)||programFor(make(to))<0)return null
 if(words.length===1&&!/\b(it|that|sound|instrument|this)\b/.test(a)&&!/(?:change|switch|swap) to/.test(a))return null
 let n=clone(state),v=make(to)
 if(/musyng kite/.test(a))v.library='kite'
 if(/fluid ?r3/.test(a))v.library='fluid'
 organFX(v,a)
 swapSound(n,i,v)
 return n
}
