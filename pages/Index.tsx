import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { calcolaCodiceFiscale, decodificaCodiceFiscale, DatiAnagrafici } from '@/lib/codiceFiscale';
import { COMUNI, cercaComune } from '@/lib/comuni';

const Index = () => {
  const [dati, setDati] = useState<DatiAnagrafici>({
    nome: '',
    cognome: '',
    sesso: 'M',
    dataNascita: '',
    comuneNascita: ''
  });
  
  const [cfCalcolato, setCfCalcolato] = useState<string>('');
  const [cfDaDecodificare, setCfDaDecodificare] = useState<string>('');
  const [decodifica, setDecodifica] = useState<{
    cognome: string;
    nome: string;
    sesso: string;
    data: string;
    comune: string;
    comuneNome: string;
    valido: boolean;
  } | null>(null);
  
  const [ricercaComune, setRicercaComune] = useState('');
  const [comuniFiltrati, setComuniFiltrati] = useState<typeof COMUNI>([]);
  const [mostraComuni, setMostraComuni] = useState(false);
  const comuneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (comuneRef.current && !comuneRef.current.contains(event.target as Node)) {
        setMostraComuni(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRicercaComune = (valore: string) => {
    setRicercaComune(valore);
    if (valore.trim()) {
      const risultati = cercaComune(valore);
      setComuniFiltrati(risultati);
      setMostraComuni(true);
    } else {
      setComuniFiltrati([]);
      setMostraComuni(false);
    }
  };

  const selezionaComune = (comune: typeof COMUNI[0]) => {
    setDati({ ...dati, comuneNascita: comune.codice });
    setRicercaComune(`${comune.nome} (${comune.provincia})`);
    setMostraComuni(false);
  };

  const handleCalcola = () => {
    if (!dati.nome || !dati.cognome || !dati.dataNascita || !dati.comuneNascita) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }
    
    const cf = calcolaCodiceFiscale(dati);
    setCfCalcolato(cf);
    toast.success(`Codice Fiscale calcolato: ${cf}`);
  };

  const handleDecodifica = () => {
    if (!cfDaDecodificare || cfDaDecodificare.length !== 16) {
      toast.error('Inserisci un codice fiscale di 16 caratteri');
      return;
    }
    
    const info = decodificaCodiceFiscale(cfDaDecodificare);
    setDecodifica({
      cognome: info.cognome,
      nome: info.nome,
      sesso: info.sesso === 'M' ? 'Maschio' : 'Femmina',
      data: `${info.giorno}/${info.mese}/${info.anno}`,
      comune: info.comune,
      comuneNome: info.comuneNome,
      valido: info.valido
    });
    
    toast.success(info.valido ? 'Codice fiscale valido' : 'Codice fiscale non valido');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 text-blue-900">
          Calcolo Codice Fiscale
        </h1>
        
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-4 text-blue-800">Calcola CF</h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="cognome">Cognome *</Label>
                <Input
                  id="cognome"
                  value={dati.cognome}
                  onChange={(e) => setDati({ ...dati, cognome: e.target.value })}
                  placeholder="ROSSI"
                />
              </div>
              
              <div>
                <Label htmlFor="nome">Nome *</Label>
                <Input
                  id="nome"
                  value={dati.nome}
                  onChange={(e) => setDati({ ...dati, nome: e.target.value })}
                  placeholder="MARIO"
                />
              </div>
              
              <div>
                <Label htmlFor="sesso">Sesso *</Label>
                <select
                  id="sesso"
                  value={dati.sesso}
                  onChange={(e) => setDati({ ...dati, sesso: e.target.value as 'M' | 'F' })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                >
                  <option value="M">Maschio</option>
                  <option value="F">Femmina</option>
                </select>
              </div>
              
              <div>
                <Label htmlFor="data">Data di nascita *</Label>
                <Input
                  id="data"
                  type="date"
                  value={dati.dataNascita}
                  onChange={(e) => setDati({ ...dati, dataNascita: e.target.value })}
                />
              </div>
              
              <div className="relative" ref={comuneRef}>
                <Label htmlFor="comune">Comune di nascita *</Label>
                <Input
                  id="comune"
                  value={ricercaComune}
                  onChange={(e) => handleRicercaComune(e.target.value)}
                  onFocus={() => ricercaComune && setMostraComuni(true)}
                  placeholder="Cerca comune..."
                  autoComplete="off"
                />
                
                {mostraComuni && comuniFiltrati.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 max-h-60 overflow-auto bg-white border border-gray-200 rounded-md shadow-lg">
                    {comuniFiltrati.map((comune) => (
                      <div
                        key={comune.codice}
                        className="px-3 py-2 cursor-pointer hover:bg-blue-50 border-b border-gray-100 last:border-0"
                        onClick={() => selezionaComune(comune)}
                      >
                        <span className="font-medium">{comune.nome}</span>
                        <span className="text-gray-500 ml-2">({comune.provincia})</span>
                        <span className="text-gray-400 text-sm ml-2">[{comune.codice}]</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <Button onClick={handleCalcola} className="w-full bg-blue-600 hover:bg-blue-700">
                Calcola Codice Fiscale
              </Button>
              
              {cfCalcolato && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg text-center">
                  <p className="text-sm text-blue-600 mb-1">Codice Fiscale:</p>
                  <p className="text-2xl font-mono font-bold text-blue-900">{cfCalcolato}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-4 text-blue-800">Decodifica CF</h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="cf">Codice Fiscale *</Label>
                <Input
                  id="cf"
                  value={cfDaDecodificare}
                  onChange={(e) => setCfDaDecodificare(e.target.value.toUpperCase())}
                  placeholder="RSSMRA..."
                  maxLength={16}
                />
              </div>
              
              <Button onClick={handleDecodifica} className="w-full bg-green-600 hover:bg-green-700">
                Decodifica Codice Fiscale
              </Button>
              
              {decodifica && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Valido:</span>
                    <span className={`font-semibold ${decodifica.valido ? 'text-green-700' : 'text-red-600'}`}>
                      {decodifica.valido ? '✓ Sì' : '✗ No'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Cognome:</span>
                    <span className="font-semibold">{decodifica.cognome}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Nome:</span>
                    <span className="font-semibold">{decodifica.nome}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Sesso:</span>
                    <span className="font-semibold">{decodifica.sesso}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Data di nascita:</span>
                    <span className="font-semibold">{decodifica.data}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Comune:</span>
                    <span className="font-semibold">{decodifica.comuneNome} [{decodifica.comune}]</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
