import React, { useState } from 'react';
import { Upload, FileImage, AlertCircle, Shield, Loader2, Download, AlertTriangle, Info } from 'lucide-react';

export default function ThreatAnalyzer() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const parseResult = (text) => {
    const lines = text.split('\n');
    const components = [];
    let currentComponent = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line.startsWith('Component id=')) {
        if (currentComponent) {
          components.push(currentComponent);
        }

        const match = line.match(/Component id=(\d+) \(([^)]+)\)/);
        if (match) {
          currentComponent = {
            id: match[1],
            type: match[2],
            evidence: '',
            exposed: false,
            threats: []
          };
        }
      }

      else if (line.startsWith('Evidence:') && currentComponent) {
        currentComponent.evidence = line.replace('Evidence:', '').trim();
      }

      else if (line.startsWith('Exposed:') && currentComponent) {
        currentComponent.exposed = line.includes('True');
      }

      else if (line.startsWith('- Threat:') && currentComponent) {
        const threatMatch = line.match(/- Threat: ([^|]+) \| Severity: (.+)/);
        if (threatMatch) {
          const threat = {
            type: threatMatch[1].trim(),
            severity: threatMatch[2].trim(),
            recommendations: []
          };

          if (i + 1 < lines.length) {
            const nextLine = lines[i + 1].trim();
            if (nextLine.startsWith('Recommendations:')) {
              threat.recommendations = nextLine
                .replace('Recommendations:', '')
                .split(';')
                .map(r => r.trim())
                .filter(r => r);
            }
          }

          currentComponent.threats.push(threat);
        }
      }
    }

    if (currentComponent) {
      components.push(currentComponent);
    }

    return components;
  };

  const translateType = (type) => {
    const translations = {
      'file storage': 'Armazenamento de Arquivos',
      'application server': 'Servidor de Aplicação',
      'auth service': 'Serviço de Autenticação',
      'api gateway': 'Gateway de API',
      'database': 'Banco de Dados',
      'cache': 'Cache',
      'queue': 'Fila',
      'load balancer': 'Balanceador de Carga',
      'firewall': 'Firewall',
      'monitoring': 'Monitoramento',
      'external service': 'Serviço Externo',
      'user': 'Usuário',
      'internet': 'Internet',
      'kms': 'Gerenciamento de Chaves',
      'waf': 'WAF'
    };
    return translations[type.toLowerCase()] || type;
  };

  const getSeverityColor = (severity) => {
    const colors = {
      'Critical': 'bg-red-900/30 border-red-500 text-red-200',
      'High': 'bg-orange-900/30 border-orange-500 text-orange-200',
      'Medium': 'bg-yellow-900/30 border-yellow-500 text-yellow-200',
      'Low': 'bg-blue-900/30 border-blue-500 text-blue-200'
    };
    return colors[severity] || 'bg-slate-900/30 border-slate-500 text-slate-200';
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'Critical' || severity === 'High') {
      return <AlertTriangle className="w-4 h-4" />;
    }
    return <Info className="w-4 h-4" />;
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setResult(null);

      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Por favor, selecione uma imagem primeiro');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Erro na análise: ${response.status}`);
      }

      const text = await response.text();
      setResult(text);
    } catch (err) {
      setError(err.message || 'Erro ao processar a imagem');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setError(null);
      setResult(null);

      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = () => {
    if (!result) return;

    const blob = new Blob([result], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stride-analysis.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const parsedComponents = result ? parseResult(result) : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-purple-400" />
            <h1 className="text-4xl font-bold text-white">Analisador de Ameaças STRIDE</h1>
          </div>
          <p className="text-purple-200 text-lg">
            Analise diagramas de arquitetura e identifique ameaças de segurança automaticamente
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left Column - Upload & Preview */}
          <div className="space-y-6">
            {/* Upload Area */}
            <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5 text-purple-400" />
                Carregar Diagrama
              </h2>

              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className="border-2 border-dashed border-purple-500/50 rounded-lg p-8 text-center hover:border-purple-400 transition-colors cursor-pointer"
                onClick={() => document.getElementById('file-input').click()}
              >
                <FileImage className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <p className="text-purple-200 mb-2">
                  Clique para selecionar ou arraste uma imagem
                </p>
                <p className="text-purple-300 text-sm">
                  Formatos suportados: PNG, JPG, JPEG
                </p>
                <input
                  id="file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {selectedFile && (
                <div className="mt-4 p-3 bg-purple-900/30 rounded-lg">
                  <p className="text-purple-200 text-sm">
                    <span className="font-semibold">Arquivo:</span> {selectedFile.name}
                  </p>
                  <p className="text-purple-300 text-xs mt-1">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={!selectedFile || analyzing}
                className="w-full mt-4 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analisando...
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5" />
                    Analisar Ameaças
                  </>
                )}
              </button>
            </div>

            {/* Image Preview */}
            {imagePreview && (
              <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
                <h3 className="text-lg font-semibold text-white mb-4">Preview da Imagem</h3>
                <div className="rounded-lg overflow-hidden border border-purple-500/30">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-auto"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Results */}
          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-6 border border-purple-500/20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-purple-400" />
                Resultado da Análise
              </h2>
              {result && (
                <button
                  onClick={handleDownload}
                  className="text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 text-sm"
                  title="Baixar relatório"
                >
                  <Download className="w-4 h-4" />
                  Baixar
                </button>
              )}
            </div>

            <div className="min-h-[500px] max-h-[700px] overflow-y-auto space-y-4">
              {!result && !error && !analyzing && (
                <div className="flex flex-col items-center justify-center h-full text-purple-300 text-center py-20">
                  <Shield className="w-20 h-20 mb-4 opacity-50" />
                  <p className="text-lg">Aguardando análise...</p>
                  <p className="text-sm mt-2">Carregue uma imagem e clique em "Analisar Ameaças"</p>
                </div>
              )}

              {analyzing && (
                <div className="flex flex-col items-center justify-center h-full text-purple-300 py-20">
                  <Loader2 className="w-16 h-16 animate-spin mb-4" />
                  <p className="text-lg">Processando diagrama...</p>
                  <p className="text-sm mt-2">Detectando componentes e ameaças STRIDE</p>
                </div>
              )}

              {error && (
                <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-red-200">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-1">Erro na Análise</p>
                      <p className="text-sm">{error}</p>
                      <p className="text-xs mt-2 text-red-300">
                        Verifique se a API está rodando em http://localhost:8000
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {result && parsedComponents.length > 0 && (
                <div className="space-y-4">
                  <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                    <h3 className="text-purple-200 font-semibold mb-2">Resumo</h3>
                    <p className="text-purple-300 text-sm">
                      {parsedComponents.length} componente(s) detectado(s) com ameaças potenciais
                    </p>
                  </div>

                  {parsedComponents.map((component, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900/50 border border-purple-500/30 rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-white font-semibold text-lg">
                            {translateType(component.type)}
                          </h3>
                          <p className="text-purple-300 text-sm">
                            ID: {component.id}
                            {component.exposed && (
                              <span className="ml-2 text-orange-400">• Exposto</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {component.threats.map((threat, tidx) => (
                          <div
                            key={tidx}
                            className={`rounded-lg p-3 border ${getSeverityColor(threat.severity)}`}
                          >
                            <div className="flex items-start gap-2 mb-2">
                              {getSeverityIcon(threat.severity)}
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-semibold">{threat.type}</span>
                                  <span className="text-xs px-2 py-1 rounded bg-black/20">
                                    {threat.severity}
                                  </span>
                                </div>

                                {threat.recommendations.length > 0 && (
                                  <div className="mt-2">
                                    <p className="text-xs font-semibold mb-1">Recomendações:</p>
                                    <ul className="text-xs space-y-1">
                                      {threat.recommendations.map((rec, ridx) => (
                                        <li key={ridx} className="flex items-start gap-1">
                                          <span className="mt-1">•</span>
                                          <span>{rec}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center text-purple-300 text-sm">
          <p>
            Powered by CLIP, Tesseract OCR & Gemini AI • STRIDE Framework
          </p>
        </div>
      </div>
    </div>
  );
}
