import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Alert, StatusBar, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const C = { bg: '#0A0805', card: '#17120A', line: '#3A2E14', gold: '#D4AF37', gold2: '#F3D679', dim: '#8C7B4F', text: '#F5ECD0', red: '#D9534F', green: '#7BC47F' };
const KEY = 'safras_bank_v1';
const DEV_PASS = '1959';
const INIT = { name: 'Jogador', balance: 5000, limit: 10000, interest: 10, loan: 0, txs: [] };

const fmt = (n) => (n < 0 ? '-' : '') + 'R$ ' + Math.abs(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const num = (s) => { const v = parseFloat(String(s).replace(/\./g, '').replace(',', '.')); return isNaN(v) ? 0 : v; };
const now = () => { const d = new Date(); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };

function Logo({ size = 64 }) {
  const r = size / 2;
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: size / 14, borderColor: C.gold2 }}>
      <View style={{ width: size * 0.78, height: size * 0.78, borderRadius: r, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.gold, fontSize: size * 0.5, fontWeight: '900', fontFamily: 'serif' }}>S</Text>
      </View>
    </View>
  );
}

function Btn({ label, onPress, ghost, style }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[s.btn, ghost && s.btnGhost, style]}>
      <Text style={[s.btnTxt, ghost && { color: C.gold }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Field({ label, value, onChangeText, numeric, secure, placeholder }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} value={String(value)} onChangeText={onChangeText} keyboardType={numeric ? 'decimal-pad' : 'default'} secureTextEntry={secure} placeholder={placeholder} placeholderTextColor={C.dim} />
    </View>
  );
}

export default function App() {
  const [d, setD] = useState(INIT);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState('home');
  const [pwModal, setPwModal] = useState(false);
  const [pw, setPw] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v) setD({ ...INIT, ...JSON.parse(v) }); }).catch(() => {}).finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {}); }, [d, ready]);

  const addTx = (nd, title, value) => ({ ...nd, txs: [{ id: Date.now() + Math.random(), title, value, date: now() }, ...nd.txs].slice(0, 100) });
  const move = (title, value, extra = {}) => setD((p) => addTx({ ...p, ...extra, balance: p.balance + value }, title, value));
  const back = () => setScreen('home');

  const openDev = () => {
    if (pw === DEV_PASS) { setPwModal(false); setPw(''); setScreen('dev'); }
    else { Alert.alert('Senha incorreta', 'Confira a senha e tente de novo.'); setPw(''); }
  };

  if (!ready) return <View style={[s.root, { alignItems: 'center', justifyContent: 'center' }]}><Logo size={90} /></View>;

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <View style={s.header}>
        {screen === 'home' ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Logo size={40} />
              <Text style={s.brand}>Safras Bank</Text>
            </View>
            <TouchableOpacity onPress={() => setPwModal(true)} style={s.gear}><Text style={{ color: C.gold, fontSize: 22 }}>⚙</Text></TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity onPress={back}><Text style={{ color: C.gold, fontSize: 16 }}>‹ Voltar</Text></TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        {screen === 'home' && <Home d={d} go={setScreen} />}
        {screen === 'pix' && <Pix d={d} move={move} back={back} />}
        {screen === 'boleto' && <Boleto d={d} move={move} back={back} />}
        {screen === 'loan' && <Loan d={d} move={move} back={back} />}
        {screen === 'extrato' && <Extrato d={d} />}
        {screen === 'dev' && <Dev d={d} setD={setD} addTx={addTx} back={back} />}
      </ScrollView>

      <Modal transparent visible={pwModal} animationType="fade" onRequestClose={() => setPwModal(false)}>
        <View style={s.modalBg}>
          <View style={s.modal}>
            <Text style={s.h2}>Acesso dev</Text>
            <Text style={{ color: C.dim, marginBottom: 14 }}>Digite a senha para editar as informações da conta.</Text>
            <Field label="Senha" value={pw} onChangeText={setPw} secure numeric />
            <Btn label="Entrar" onPress={openDev} />
            <Btn label="Cancelar" ghost style={{ marginTop: 10 }} onPress={() => { setPwModal(false); setPw(''); }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Home({ d, go }) {
  const items = [['pix', '◈', 'PIX'], ['boleto', '▤', 'Pagar boleto'], ['loan', '❖', 'Empréstimo'], ['extrato', '☰', 'Extrato']];
  return (
    <>
      <Text style={{ color: C.dim, fontSize: 15 }}>Olá,</Text>
      <Text style={s.hello}>{d.name}</Text>
      <View style={s.balanceCard}>
        <View style={s.stripe} />
        <Text style={{ color: C.dim, fontSize: 13 }}>Saldo em conta</Text>
        <Text style={s.balance}>{fmt(d.balance)}</Text>
        <View style={s.rule} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View><Text style={s.small}>Limite de crédito</Text><Text style={s.smallV}>{fmt(d.limit)}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={s.small}>Dívida de empréstimo</Text><Text style={[s.smallV, d.loan > 0 && { color: C.red }]}>{fmt(d.loan)}</Text></View>
        </View>
      </View>
      <View style={s.grid}>
        {items.map(([k, ic, l]) => (
          <TouchableOpacity key={k} style={s.tile} activeOpacity={0.8} onPress={() => go(k)}>
            <Text style={s.tileIcon}>{ic}</Text>
            <Text style={s.tileTxt}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={[s.h2, { marginTop: 26 }]}>Últimas movimentações</Text>
      <TxList txs={d.txs.slice(0, 4)} />
    </>
  );
}

function TxList({ txs }) {
  if (!txs.length) return <Text style={{ color: C.dim, marginTop: 8 }}>Nenhuma movimentação ainda. Faça um PIX para começar.</Text>;
  return txs.map((t) => (
    <View key={t.id} style={s.tx}>
      <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 15 }}>{t.title}</Text><Text style={s.small}>{t.date}</Text></View>
      <Text style={{ color: t.value < 0 ? C.red : C.green, fontWeight: '700' }}>{t.value < 0 ? '-' : '+'} {fmt(Math.abs(t.value))}</Text>
    </View>
  ));
}

function Pix({ d, move, back }) {
  const [mode, setMode] = useState('send');
  const [who, setWho] = useState('');
  const [val, setVal] = useState('');
  const go = () => {
    const v = num(val);
    if (v <= 0) return Alert.alert('Valor inválido', 'Digite um valor maior que zero.');
    if (!who.trim()) return Alert.alert('Falta o nome', mode === 'send' ? 'Informe quem vai receber.' : 'Informe quem enviou.');
    if (mode === 'send') {
      if (v > d.balance) return Alert.alert('Saldo insuficiente', 'Seu saldo é ' + fmt(d.balance) + '.');
      move('PIX enviado para ' + who.trim(), -v);
    } else move('PIX recebido de ' + who.trim(), v);
    Alert.alert('PIX concluído', (mode === 'send' ? 'Enviado: ' : 'Recebido: ') + fmt(v), [{ text: 'OK', onPress: back }]);
  };
  return (
    <>
      <Text style={s.h1}>PIX</Text>
      <View style={s.tabs}>
        <TouchableOpacity style={[s.tab, mode === 'send' && s.tabOn]} onPress={() => setMode('send')}><Text style={[s.tabTxt, mode === 'send' && { color: C.bg }]}>Enviar</Text></TouchableOpacity>
        <TouchableOpacity style={[s.tab, mode === 'recv' && s.tabOn]} onPress={() => setMode('recv')}><Text style={[s.tabTxt, mode === 'recv' && { color: C.bg }]}>Receber</Text></TouchableOpacity>
      </View>
      <Field label={mode === 'send' ? 'Para quem (nome ou chave)' : 'De quem'} value={who} onChangeText={setWho} placeholder="Ex.: Maria" />
      <Field label="Valor (R$)" value={val} onChangeText={setVal} numeric placeholder="0,00" />
      <Btn label={mode === 'send' ? 'Enviar PIX' : 'Registrar PIX recebido'} onPress={go} />
    </>
  );
}

function Boleto({ d, move, back }) {
  const [code, setCode] = useState('');
  const [val, setVal] = useState('');
  const go = () => {
    const v = num(val);
    if (v <= 0) return Alert.alert('Valor inválido', 'Digite o valor do boleto.');
    if (v > d.balance) return Alert.alert('Saldo insuficiente', 'Seu saldo é ' + fmt(d.balance) + '.');
    move('Boleto pago' + (code.trim() ? ' (' + code.trim().slice(0, 12) + ')' : ''), -v);
    Alert.alert('Boleto pago', fmt(v), [{ text: 'OK', onPress: back }]);
  };
  return (
    <>
      <Text style={s.h1}>Pagar boleto</Text>
      <Field label="Código de barras ou descrição" value={code} onChangeText={setCode} placeholder="Ex.: Aluguel da fazenda" />
      <Field label="Valor (R$)" value={val} onChangeText={setVal} numeric placeholder="0,00" />
      <Btn label="Pagar boleto" onPress={go} />
    </>
  );
}

function Loan({ d, move, back }) {
  const [val, setVal] = useState('');
  const avail = Math.max(0, d.limit - d.loan);
  const ask = () => {
    const v = num(val);
    if (v <= 0) return Alert.alert('Valor inválido', 'Digite quanto quer pedir.');
    if (v > avail) return Alert.alert('Acima do limite', 'Você ainda pode pedir ' + fmt(avail) + '.');
    const debt = v * (1 + d.interest / 100);
    move('Empréstimo contratado', v, { loan: d.loan + debt });
    Alert.alert('Empréstimo aprovado', 'Você recebeu ' + fmt(v) + '. A dívida a pagar é ' + fmt(debt) + '.', [{ text: 'OK', onPress: back }]);
  };
  const pay = () => {
    const v = Math.min(num(val), d.loan);
    if (d.loan <= 0) return Alert.alert('Sem dívida', 'Você não tem empréstimo em aberto.');
    if (v <= 0) return Alert.alert('Valor inválido', 'Digite quanto quer pagar.');
    if (v > d.balance) return Alert.alert('Saldo insuficiente', 'Seu saldo é ' + fmt(d.balance) + '.');
    move('Pagamento de empréstimo', -v, { loan: d.loan - v });
    Alert.alert('Pagamento feito', fmt(v), [{ text: 'OK', onPress: back }]);
  };
  return (
    <>
      <Text style={s.h1}>Empréstimo</Text>
      <View style={[s.balanceCard, { padding: 16 }]}>
        <Text style={s.small}>Disponível para pedir</Text><Text style={s.smallV}>{fmt(avail)}</Text>
        <Text style={[s.small, { marginTop: 10 }]}>Juros</Text><Text style={s.smallV}>{d.interest}%</Text>
        <Text style={[s.small, { marginTop: 10 }]}>Dívida atual</Text><Text style={[s.smallV, d.loan > 0 && { color: C.red }]}>{fmt(d.loan)}</Text>
      </View>
      <Field label="Valor (R$)" value={val} onChangeText={setVal} numeric placeholder="0,00" />
      <Btn label="Solicitar empréstimo" onPress={ask} />
      <Btn label="Pagar dívida" ghost style={{ marginTop: 10 }} onPress={pay} />
    </>
  );
}

function Extrato({ d }) {
  return (<><Text style={s.h1}>Extrato</Text><TxList txs={d.txs} /></>);
}

function Dev({ d, setD, addTx, back }) {
  const [f, setF] = useState({ name: d.name, balance: String(d.balance), limit: String(d.limit), interest: String(d.interest), loan: String(d.loan) });
  const [adj, setAdj] = useState('');
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const save = () => {
    const nd = { ...d, name: f.name.trim() || 'Jogador', balance: num(f.balance), limit: num(f.limit), interest: num(f.interest), loan: num(f.loan) };
    setD(nd);
    Alert.alert('Salvo', 'As informações da conta foram atualizadas.', [{ text: 'OK', onPress: back }]);
  };
  const adjust = (sign) => {
    const v = num(adj);
    if (v <= 0) return Alert.alert('Valor inválido', 'Digite um valor maior que zero.');
    const nd = addTx({ ...d, balance: d.balance + sign * v }, sign > 0 ? 'Crédito do banco' : 'Débito do banco', sign * v);
    setD(nd); setF({ ...f, balance: String(nd.balance) }); setAdj('');
  };
  const clear = () => Alert.alert('Limpar extrato?', 'Isso apaga todo o histórico.', [{ text: 'Cancelar' }, { text: 'Limpar', style: 'destructive', onPress: () => setD({ ...d, txs: [] }) }]);
  const reset = () => Alert.alert('Resetar conta?', 'Volta tudo para os valores iniciais.', [{ text: 'Cancelar' }, { text: 'Resetar', style: 'destructive', onPress: () => { setD(INIT); back(); } }]);
  return (
    <>
      <Text style={s.h1}>Acesso dev</Text>
      <Field label="Nome do jogador" value={f.name} onChangeText={set('name')} />
      <Field label="Saldo (R$)" value={f.balance} onChangeText={set('balance')} numeric />
      <Field label="Limite de crédito (R$)" value={f.limit} onChangeText={set('limit')} numeric />
      <Field label="Juros do empréstimo (%)" value={f.interest} onChangeText={set('interest')} numeric />
      <Field label="Dívida atual (R$)" value={f.loan} onChangeText={set('loan')} numeric />
      <Btn label="Salvar alterações" onPress={save} />
      <Text style={[s.h2, { marginTop: 28 }]}>Ajuste rápido de saldo</Text>
      <Field label="Valor (R$)" value={adj} onChangeText={setAdj} numeric placeholder="0,00" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn label="Adicionar" style={{ flex: 1 }} onPress={() => adjust(1)} />
        <Btn label="Remover" ghost style={{ flex: 1 }} onPress={() => adjust(-1)} />
      </View>
      <Btn label="Limpar extrato" ghost style={{ marginTop: 24 }} onPress={clear} />
      <Btn label="Resetar conta" ghost style={{ marginTop: 10, borderColor: C.red }} onPress={reset} />
    </>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: (StatusBar.currentHeight || 40) + 8, paddingHorizontal: 20, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line },
  brand: { color: C.gold, fontSize: 24, fontWeight: '800', marginLeft: 10, fontFamily: 'serif', letterSpacing: 0.5 },
  gear: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  hello: { color: C.text, fontSize: 28, fontWeight: '700', fontFamily: 'serif', marginBottom: 16 },
  balanceCard: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.gold, padding: 20, overflow: 'hidden' },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, backgroundColor: C.gold },
  balance: { color: C.gold2, fontSize: 38, fontWeight: '800', marginVertical: 6 },
  rule: { height: 1, backgroundColor: C.line, marginVertical: 14 },
  small: { color: C.dim, fontSize: 12 },
  smallV: { color: C.text, fontSize: 16, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 18 },
  tile: { width: '48%', backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingVertical: 22, alignItems: 'center', marginBottom: 12 },
  tileIcon: { color: C.gold, fontSize: 30, marginBottom: 8 },
  tileTxt: { color: C.text, fontSize: 15, fontWeight: '600' },
  h1: { color: C.gold, fontSize: 30, fontWeight: '800', fontFamily: 'serif', marginBottom: 18 },
  h2: { color: C.gold, fontSize: 19, fontWeight: '700', fontFamily: 'serif', marginBottom: 10 },
  label: { color: C.dim, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: C.card, color: C.text, borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 17 },
  btn: { backgroundColor: C.gold, borderRadius: 12, paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: C.gold },
  btnGhost: { backgroundColor: 'transparent' },
  btnTxt: { color: C.bg, fontWeight: '800', fontSize: 16 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderColor: C.gold, borderRadius: 12, marginBottom: 18, overflow: 'hidden' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabOn: { backgroundColor: C.gold },
  tabTxt: { color: C.gold, fontWeight: '700' },
  tx: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: C.bg, borderRadius: 18, borderWidth: 1, borderColor: C.gold, padding: 22 },
});
