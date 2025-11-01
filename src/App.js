import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Image as ImageIcon, Type, Droplet, Eraser, Square, Circle, Minus, Trash2, Crop, Sparkles } from 'lucide-react';

const ImageEditor = () => {
  const [image, setImage] = useState(null);
  const [overlayImage, setOverlayImage] = useState(null);
  const [watermark, setWatermark] = useState(null);
  const [tool, setTool] = useState('none');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [scale, setScale] = useState(100);
  const [exportFormat, setExportFormat] = useState('png');
  const [text, setText] = useState('');
  const [font, setFont] = useState('Arial');
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState('#000000');
  const [drawColor, setDrawColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(5);
  const [isDrawing, setIsDrawing] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [cropStart, setCropStart] = useState(null);
  const [cropEnd, setCropEnd] = useState(null);
  const [watermarkPos, setWatermarkPos] = useState({ x: 20, y: 20 });
  const [overlayPos, setOverlayPos] = useState({ x: 50, y: 50 });
  const [textElements, setTextElements] = useState([]);
  const [shapes, setShapes] = useState([]);
  
  const canvasRef = useRef(null);
  const drawingLayerRef = useRef(null);
  const fileInputRef = useRef(null);
  const watermarkInputRef = useRef(null);
  const overlayInputRef = useRef(null);

  const fonts = [
    'Arial',
    'Georgia',
    'Times New Roman',
    'Courier New',
    'Verdana',
    'Helvetica',
    'Trebuchet MS',
    'Impact',
    'Comic Sans MS',
    'Palatino'
  ];

  useEffect(() => {
    if (image) {
      drawCanvas();
    }
  }, [image, brightness, contrast, saturation, scale, watermark, watermarkPos, overlayImage, overlayPos, textElements, shapes]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
          // Reset drawing layer
          if (drawingLayerRef.current) {
            const ctx = drawingLayerRef.current.getContext('2d');
            ctx.clearRect(0, 0, drawingLayerRef.current.width, drawingLayerRef.current.height);
          }
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleWatermarkUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => setWatermark(img);
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOverlayUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => setOverlayImage(img);
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const removeBackground = async () => {
    if (!image) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Simple background removal based on edge detection
    // Sample the corners to determine background color
    const corners = [
      [0, 0],
      [canvas.width - 1, 0],
      [0, canvas.height - 1],
      [canvas.width - 1, canvas.height - 1]
    ];
    
    let bgR = 0, bgG = 0, bgB = 0;
    corners.forEach(([x, y]) => {
      const i = (y * canvas.width + x) * 4;
      bgR += data[i];
      bgG += data[i + 1];
      bgB += data[i + 2];
    });
    bgR /= 4; bgG /= 4; bgB /= 4;
    
    const threshold = 50;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      const diff = Math.sqrt(
        Math.pow(r - bgR, 2) +
        Math.pow(g - bgG, 2) +
        Math.pow(b - bgB, 2)
      );
      
      if (diff < threshold) {
        data[i + 3] = 0;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    const newImg = new Image();
    newImg.onload = () => setImage(newImg);
    newImg.src = canvas.toDataURL();
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    
    const scaleFactor = scale / 100;
    canvas.width = image.width * scaleFactor;
    canvas.height = image.height * scaleFactor;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply filters
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';
    
    // Draw overlay image
    if (overlayImage) {
      ctx.drawImage(overlayImage, overlayPos.x, overlayPos.y, overlayImage.width * 0.3, overlayImage.height * 0.3);
    }
    
    // Draw shapes
    shapes.forEach(shape => {
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.size;
      ctx.beginPath();
      
      if (shape.type === 'rectangle') {
        ctx.rect(shape.x, shape.y, shape.width, shape.height);
      } else if (shape.type === 'circle') {
        const radius = Math.sqrt(Math.pow(shape.width, 2) + Math.pow(shape.height, 2)) / 2;
        ctx.arc(shape.x + shape.width / 2, shape.y + shape.height / 2, radius, 0, Math.PI * 2);
      } else if (shape.type === 'line') {
        ctx.moveTo(shape.x, shape.y);
        ctx.lineTo(shape.x + shape.width, shape.y + shape.height);
      }
      
      ctx.stroke();
    });
    
    // Draw text elements
    textElements.forEach(textEl => {
      ctx.font = `${textEl.size}px ${textEl.font}`;
      ctx.fillStyle = textEl.color;
      ctx.fillText(textEl.text, textEl.x, textEl.y);
    });
    
    // Draw watermark
    if (watermark) {
      ctx.globalAlpha = 0.6;
      ctx.drawImage(watermark, watermarkPos.x, watermarkPos.y, watermark.width * 0.2, watermark.height * 0.2);
      ctx.globalAlpha = 1;
    }
    
    // Draw from drawing layer
    if (drawingLayerRef.current) {
      ctx.drawImage(drawingLayerRef.current, 0, 0);
    }
  };

  const handleCanvasMouseDown = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (cropMode) {
      setCropStart({ x, y });
      setCropEnd({ x, y });
    } else if (tool === 'pencil' || tool === 'eraser') {
      setIsDrawing(true);
      const drawCanvas = drawingLayerRef.current;
      if (!drawCanvas) {
        const dc = document.createElement('canvas');
        dc.width = canvas.width;
        dc.height = canvas.height;
        drawingLayerRef.current = dc;
      }
      const ctx = drawingLayerRef.current.getContext('2d');
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (tool === 'text') {
      if (text) {
        setTextElements([...textElements, { text, x, y, font, size: fontSize, color: textColor }]);
        setText('');
      }
    } else if (tool === 'rectangle' || tool === 'circle' || tool === 'line') {
      setCropStart({ x, y });
      setCropEnd({ x, y });
    }
  };

  const handleCanvasMouseMove = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (cropMode && cropStart) {
      setCropEnd({ x, y });
    } else if (isDrawing && (tool === 'pencil' || tool === 'eraser')) {
      const ctx = drawingLayerRef.current.getContext('2d');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = brushSize;
      
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = drawColor;
      }
      
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      drawCanvas();
    } else if (cropStart && (tool === 'rectangle' || tool === 'circle' || tool === 'line')) {
      setCropEnd({ x, y });
    }
  };

  const handleCanvasMouseUp = () => {
    if (cropMode && cropStart && cropEnd) {
      performCrop();
    } else if (tool === 'rectangle' || tool === 'circle' || tool === 'line') {
      if (cropStart && cropEnd) {
        const width = cropEnd.x - cropStart.x;
        const height = cropEnd.y - cropStart.y;
        setShapes([...shapes, {
          type: tool,
          x: cropStart.x,
          y: cropStart.y,
          width,
          height,
          color: drawColor,
          size: brushSize
        }]);
        setCropStart(null);
        setCropEnd(null);
      }
    }
    setIsDrawing(false);
  };

  const performCrop = () => {
    if (!cropStart || !cropEnd) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const x = Math.min(cropStart.x, cropEnd.x);
    const y = Math.min(cropStart.y, cropEnd.y);
    const width = Math.abs(cropEnd.x - cropStart.x);
    const height = Math.abs(cropEnd.y - cropStart.y);
    
    const imageData = ctx.getImageData(x, y, width, height);
    
    const newCanvas = document.createElement('canvas');
    newCanvas.width = width;
    newCanvas.height = height;
    const newCtx = newCanvas.getContext('2d');
    newCtx.putImageData(imageData, 0, 0);
    
    const newImg = new Image();
    newImg.onload = () => {
      setImage(newImg);
      setCropMode(false);
      setCropStart(null);
      setCropEnd(null);
      // Clear drawing layer
      if (drawingLayerRef.current) {
        drawingLayerRef.current = null;
      }
    };
    newImg.src = newCanvas.toDataURL();
  };

  const deleteSelection = () => {
    if (!cropStart || !cropEnd || !image) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const x = Math.min(cropStart.x, cropEnd.x);
    const y = Math.min(cropStart.y, cropEnd.y);
    const width = Math.abs(cropEnd.x - cropStart.x);
    const height = Math.abs(cropEnd.y - cropStart.y);
    
    // Redraw everything except the selected area
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(tempCanvas, 0, 0);
    ctx.clearRect(x, y, width, height);
    
    const newImg = new Image();
    newImg.onload = () => {
      setImage(newImg);
      setCropStart(null);
      setCropEnd(null);
    };
    newImg.src = canvas.toDataURL();
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = `edited-image.${exportFormat}`;
    link.href = canvas.toDataURL(`image/${exportFormat}`);
    link.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-6 flex items-center gap-3">
          <Sparkles className="text-purple-400" />
          Mini Image Editor
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Toolbar */}
          <div className="lg:col-span-1 bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 space-y-4 h-fit">
            <div>
              <label className="block text-white text-sm font-medium mb-2">Load Image</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2"
              >
                <Upload size={18} />
                Upload Image
              </button>
            </div>

            {image && (
              <>
                <div className="border-t border-slate-700 pt-4">
                  <label className="block text-white text-sm font-medium mb-2">Tools</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => { setTool('pencil'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'pencil' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Type size={16} />
                      Pencil
                    </button>
                    <button
                      onClick={() => { setTool('eraser'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'eraser' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Eraser size={16} />
                      Eraser
                    </button>
                    <button
                      onClick={() => { setTool('text'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'text' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Type size={16} />
                      Text
                    </button>
                    <button
                      onClick={() => { setCropMode(true); setTool('none'); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${cropMode ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Crop size={16} />
                      Crop
                    </button>
                    <button
                      onClick={() => { setTool('rectangle'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'rectangle' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Square size={16} />
                      Square
                    </button>
                    <button
                      onClick={() => { setTool('circle'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'circle' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Circle size={16} />
                      Circle
                    </button>
                    <button
                      onClick={() => { setTool('line'); setCropMode(false); }}
                      className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${tool === 'line' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                      <Minus size={16} />
                      Line
                    </button>
                  </div>
                </div>

                {tool === 'text' && (
                  <div className="space-y-3 border-t border-slate-700 pt-4">
                    <input
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Enter text..."
                      className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg"
                    />
                    <select
                      value={font}
                      onChange={(e) => setFont(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg"
                    >
                      {fonts.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg"
                      placeholder="Font size"
                    />
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-full h-10 rounded-lg"
                    />
                  </div>
                )}

                {(tool === 'pencil' || tool === 'eraser' || tool === 'rectangle' || tool === 'circle' || tool === 'line') && (
                  <div className="space-y-3 border-t border-slate-700 pt-4">
                    <label className="block text-white text-sm">Brush Size: {brushSize}px</label>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full"
                    />
                    {tool !== 'eraser' && (
                      <>
                        <label className="block text-white text-sm">Color</label>
                        <input
                          type="color"
                          value={drawColor}
                          onChange={(e) => setDrawColor(e.target.value)}
                          className="w-full h-10 rounded-lg"
                        />
                      </>
                    )}
                  </div>
                )}

                <div className="space-y-3 border-t border-slate-700 pt-4">
                  <label className="block text-white text-sm">Brightness: {brightness}%</label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full"
                  />
                  
                  <label className="block text-white text-sm">Contrast: {contrast}%</label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full"
                  />
                  
                  <label className="block text-white text-sm">Saturation: {saturation}%</label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full"
                  />
                  
                  <label className="block text-white text-sm">Scale: {scale}%</label>
                  <input
                    type="range"
                    min="10"
                    max="200"
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="border-t border-slate-700 pt-4">
                  <button
                    onClick={removeBackground}
                    className="w-full bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg mb-3"
                  >
                    Remove Background
                  </button>
                  
                  <input
                    ref={watermarkInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleWatermarkUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => watermarkInputRef.current?.click()}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg mb-3"
                  >
                    <Droplet size={16} className="inline mr-2" />
                    Add Watermark
                  </button>

                  {watermark && (
                    <div className="space-y-2 mb-3">
                      <label className="block text-white text-xs">Watermark X: {watermarkPos.x}</label>
                      <input
                        type="range"
                        min="0"
                        max="500"
                        value={watermarkPos.x}
                        onChange={(e) => setWatermarkPos({...watermarkPos, x: Number(e.target.value)})}
                        className="w-full"
                      />
                      <label className="block text-white text-xs">Watermark Y: {watermarkPos.y}</label>
                      <input
                        type="range"
                        min="0"
                        max="500"
                        value={watermarkPos.y}
                        onChange={(e) => setWatermarkPos({...watermarkPos, y: Number(e.target.value)})}
                        className="w-full"
                      />
                    </div>
                  )}
                  
                  <input
                    ref={overlayInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleOverlayUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => overlayInputRef.current?.click()}
                    className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg mb-3"
                  >
                    <ImageIcon size={16} className="inline mr-2" />
                    Add Overlay Image
                  </button>

                  {overlayImage && (
                    <div className="space-y-2 mb-3">
                      <label className="block text-white text-xs">Overlay X: {overlayPos.x}</label>
                      <input
                        type="range"
                        min="0"
                        max="500"
                        value={overlayPos.x}
                        onChange={(e) => setOverlayPos({...overlayPos, x: Number(e.target.value)})}
                        className="w-full"
                      />
                      <label className="block text-white text-xs">Overlay Y: {overlayPos.y}</label>
                      <input
                        type="range"
                        min="0"
                        max="500"
                        value={overlayPos.y}
                        onChange={(e) => setOverlayPos({...overlayPos, y: Number(e.target.value)})}
                        className="w-full"
                      />
                    </div>
                  )}

                  {cropStart && cropEnd && (
                    <button
                      onClick={deleteSelection}
                      className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg mb-3"
                    >
                      <Trash2 size={16} className="inline mr-2" />
                      Delete Selection
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-700 pt-4">
                  <label className="block text-white text-sm font-medium mb-2">Export Format</label>
                  <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg mb-3"
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPEG</option>
                    <option value="webp">WebP</option>
                  </select>
                  
                  <button
                    onClick={downloadImage}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2"
                  >
                    <Download size={18} />
                    Download Image
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-3 bg-slate-800/50 backdrop-blur-sm rounded-xl p-6">
            {!image ? (
              <div className="h-96 flex items-center justify-center text-slate-400">
                <div className="text-center">
                  <Upload size={48} className="mx-auto mb-4" />
                  <p>Upload an image to get started</p>
                </div>
              </div>
            ) : (
              <div className="relative overflow-auto max-h-[calc(100vh-8rem)] bg-slate-900/50 rounded-lg p-4">
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                  className="max-w-full mx-auto cursor-crosshair"
                  style={{ 
                    border: '2px solid rgba(147, 51, 234, 0.3)',
                    boxShadow: '0 0 20px rgba(147, 51, 234, 0.2)'
                  }}
                />
                {cropMode && cropStart && cropEnd && (
                  <div
                    className="absolute border-2 border-purple-500 bg-purple-500/20"
                    style={{
                      left: Math.min(cropStart.x, cropEnd.x) + 16,
                      top: Math.min(cropStart.y, cropEnd.y) + 16,
                      width: Math.abs(cropEnd.x - cropStart.x),
                      height: Math.abs(cropEnd.y - cropStart.y),
                      pointerEvents: 'none'
                    }}
                  />
                )}
                {(tool === 'rectangle' || tool === 'circle' || tool === 'line') && cropStart && cropEnd && (
                  <div
                    className="absolute border-2 border-purple-500 bg-purple-500/10"
                    style={{
                      left: Math.min(cropStart.x, cropEnd.x) + 16,
                      top: Math.min(cropStart.y, cropEnd.y) + 16,
                      width: Math.abs(cropEnd.x - cropStart.x),
                      height: Math.abs(cropEnd.y - cropStart.y),
                      pointerEvents: 'none',
                      borderRadius: tool === 'circle' ? '50%' : '0'
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageEditor;