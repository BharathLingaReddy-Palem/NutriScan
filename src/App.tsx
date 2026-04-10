import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, Camera, Utensils, Info, ListChecks, Flame, ChevronRight, 
  Loader2, X, Settings2, Sparkles, ShoppingCart, MessageSquare, 
  Wine, Clock, Gauge, Share2, Download, Send, User, Bot, CheckCircle2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { analyzeFoodImage, chatWithSousChef, FoodAnalysis } from './services/GeminiService';
import { cn } from '@/lib/utils';

type UnitSystem = 'metric' | 'alternative';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  
  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Grocery List State
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImage(base64String);
        processImage(base64String, file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (base64Data: string, mimeType: string) => {
    setIsLoading(true);
    setError(null);
    setAnalysis(null);
    setChatHistory([]);
    setCheckedItems({});
    try {
      const base64Content = base64Data.split(',')[1];
      const result = await analyzeFoodImage(base64Content, mimeType);
      setAnalysis(result);
    } catch (err) {
      console.error(err);
      setError('Failed to analyze the image. Please try again with a clearer photo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || !analysis || isChatLoading) return;

    const newMessage: ChatMessage = { role: 'user', text: userInput };
    setChatHistory(prev => [...prev, newMessage]);
    setUserInput('');
    setIsChatLoading(true);

    try {
      const response = await chatWithSousChef(
        analysis.name,
        analysis.instructions,
        analysis.ingredients,
        chatHistory,
        userInput
      );
      setChatHistory(prev => [...prev, { role: 'model', text: response }]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, { role: 'model', text: "I'm sorry, I'm having trouble connecting right now." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setAnalysis(null);
    setError(null);
    setChatHistory([]);
    setCheckedItems({});
  };

  const formatNutrient = (value: number, type: 'energy' | 'mass') => {
    if (unitSystem === 'metric') {
      return type === 'energy' ? `${Math.round(value)} kcal` : `${value.toFixed(1)}g`;
    } else {
      return type === 'energy' 
        ? `${Math.round(value * 4.184)} kJ` 
        : `${(value * 0.035274).toFixed(2)} oz`;
    }
  };

  const toggleItem = (item: string) => {
    setCheckedItems(prev => ({ ...prev, [item]: !prev[item] }));
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground">
              <Utensils className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-heading font-bold tracking-tight">NutriScan AI</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-full border border-border">
              <span className={cn("text-xs font-medium transition-colors", unitSystem === 'metric' ? "text-primary" : "text-muted-foreground")}>Metric</span>
              <Switch 
                checked={unitSystem === 'alternative'} 
                onCheckedChange={(checked) => setUnitSystem(checked ? 'alternative' : 'metric')}
                className="scale-75"
              />
              <span className={cn("text-xs font-medium transition-colors", unitSystem === 'alternative' ? "text-primary" : "text-muted-foreground")}>Imperial/kJ</span>
            </div>
            <Button variant="ghost" size="sm" onClick={reset} className="font-medium">
              New Scan
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-6xl mx-auto space-y-12">
          
          {/* Hero / Upload Section */}
          {!image && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-6"
            >
              <div className="space-y-4">
                <h2 className="text-4xl md:text-6xl font-heading font-semibold leading-tight">
                  What's on your plate today?
                </h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  Upload a photo of your meal to instantly identify ingredients, 
                  get cooking steps, and see detailed nutritional information.
                </p>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="relative group cursor-pointer max-w-xl mx-auto"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-primary/10 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative bg-card border-2 border-dashed border-muted-foreground/20 rounded-3xl p-12 flex flex-col items-center gap-4 hover:border-primary/50 transition-colors">
                  <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center text-primary">
                    <Camera className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xl font-medium">Click to upload or drag and drop</p>
                    <p className="text-muted-foreground">PNG, JPG or WebP (max. 10MB)</p>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 pt-4">
                <p className="text-sm text-muted-foreground">No photo handy?</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="rounded-full"
                  onClick={async () => {
                    const sampleUrl = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=1000';
                    setIsLoading(true);
                    setImage(sampleUrl);
                    try {
                      const response = await fetch(sampleUrl);
                      const blob = await response.blob();
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        const base64 = reader.result as string;
                        processImage(base64, blob.type);
                      };
                      reader.readAsDataURL(blob);
                    } catch (e) {
                      console.error(e);
                      setError('Failed to load sample image.');
                      setIsLoading(false);
                    }
                  }}
                >
                  Try an Example
                </Button>
              </div>
            </motion.div>
          )}

          {/* Results Section */}
          <AnimatePresence mode="wait">
            {image && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8"
              >
                {/* Left Column: Image & Quick Stats */}
                <div className="lg:col-span-4 space-y-6">
                  <Card className="overflow-hidden border-none shadow-2xl rounded-3xl">
                    <div className="relative aspect-square">
                      <img 
                        src={image} 
                        alt="Uploaded food" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-4 right-4 flex gap-2">
                        {analysis && (
                          <Dialog>
                            <DialogTrigger>
                              <Button variant="secondary" size="icon" className="rounded-full shadow-lg">
                                <Share2 className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md rounded-3xl">
                              <DialogHeader>
                                <DialogTitle className="font-heading text-2xl">Social Foodie Card</DialogTitle>
                                <DialogDescription>Share your healthy choice with the world!</DialogDescription>
                              </DialogHeader>
                              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border shadow-inner bg-background">
                                <img src={image} className="absolute inset-0 w-full h-full object-cover opacity-40 blur-sm" />
                                <div className="relative h-full p-8 flex flex-col justify-between z-10">
                                  <div className="space-y-2">
                                    <Badge className="bg-primary text-primary-foreground">NutriScan AI</Badge>
                                    <h3 className="text-3xl font-heading font-bold">{analysis.name}</h3>
                                  </div>
                                  <div className="flex items-center justify-between bg-white/80 backdrop-blur p-4 rounded-2xl border">
                                    <div className="flex items-center gap-4">
                                      <div className={cn(
                                        "w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl",
                                        analysis.healthScore.grade === 'A' && "bg-[#008b4c]",
                                        analysis.healthScore.grade === 'B' && "bg-[#80bc29]",
                                        analysis.healthScore.grade === 'C' && "bg-[#fccb12] text-black",
                                        analysis.healthScore.grade === 'D' && "bg-[#ee8100]",
                                        analysis.healthScore.grade === 'E' && "bg-[#e63e11]"
                                      )}>
                                        {analysis.healthScore.grade}
                                      </div>
                                      <div>
                                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nutri-Score</p>
                                        <p className="text-lg font-bold">{analysis.healthScore.score}/100</p>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Calories</p>
                                      <p className="text-lg font-bold">{analysis.nutritionalInfo.calories} kcal</p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button className="w-full rounded-full">
                                  <Download className="w-4 h-4 mr-2" /> Download Image
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                        <Button 
                          variant="secondary" 
                          size="icon" 
                          className="rounded-full shadow-lg"
                          onClick={reset}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>

                  {analysis && (
                    <Card className="rounded-3xl border-none bg-secondary/30 p-6 space-y-6">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="flex flex-col items-center text-center">
                          <Clock className="w-5 h-5 text-primary mb-1" />
                          <span className="text-sm font-bold">{analysis.timing.prepTime}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold">Prep</span>
                        </div>
                        <div className="flex flex-col items-center text-center border-x border-border">
                          <Utensils className="w-5 h-5 text-primary mb-1" />
                          <span className="text-sm font-bold">{analysis.timing.cookTime}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold">Cook</span>
                        </div>
                        <div className="flex flex-col items-center text-center">
                          <Gauge className="w-5 h-5 text-primary mb-1" />
                          <span className="text-sm font-bold">{analysis.timing.difficulty}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold">Level</span>
                        </div>
                      </div>
                      
                      <Separator className="bg-border" />

                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-primary">
                          <Wine className="w-5 h-5" />
                          <h4 className="font-heading font-semibold">Perfect Pairings</h4>
                        </div>
                        <div className="space-y-3">
                          {analysis.pairings.map((p, i) => (
                            <div key={i} className="text-sm">
                              <p className="font-bold text-primary">{p.name} <span className="text-[10px] uppercase text-muted-foreground ml-1">({p.type})</span></p>
                              <p className="text-muted-foreground text-xs leading-relaxed">{p.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  )}

                  {error && (
                    <div className="p-4 bg-destructive/10 text-destructive rounded-2xl border border-destructive/20 flex items-center gap-3">
                      <Info className="w-5 h-5" />
                      <p className="font-medium">{error}</p>
                    </div>
                  )}

                  {isLoading && (
                    <Card className="rounded-3xl border-none bg-secondary/50 p-6 space-y-4">
                      <div className="flex items-center gap-3 text-primary">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <p className="font-medium">Analyzing your meal...</p>
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </Card>
                  )}
                </div>

                {/* Right Column: Analysis Content */}
                <div className="lg:col-span-8 space-y-8">
                  {isLoading ? (
                    <div className="space-y-8">
                      <div className="space-y-4">
                        <Skeleton className="h-12 w-3/4" />
                        <Skeleton className="h-6 w-full" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <Skeleton className="h-24 rounded-2xl" />
                        <Skeleton className="h-24 rounded-2xl" />
                      </div>
                      <div className="space-y-4">
                        <Skeleton className="h-8 w-1/4" />
                        <Skeleton className="h-32 rounded-2xl" />
                      </div>
                    </div>
                  ) : analysis ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-8"
                    >
                      {/* Title & Description */}
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <h2 className="text-4xl md:text-5xl font-heading font-bold">{analysis.name}</h2>
                            <Badge variant="secondary" className="px-3 py-1 text-sm font-medium bg-primary/10 text-primary border-none">
                              AI Identified
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Dialog>
                              <DialogTrigger>
                                <Button variant="outline" size="sm" className="rounded-full">
                                  <ShoppingCart className="w-4 h-4 mr-2" /> Grocery List
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="sm:max-w-lg rounded-3xl max-h-[80vh] flex flex-col">
                                <DialogHeader>
                                  <DialogTitle className="font-heading text-2xl flex items-center gap-2">
                                    <ShoppingCart className="w-6 h-6 text-primary" />
                                    Shopping Checklist
                                  </DialogTitle>
                                  <DialogDescription>Categorized ingredients for your next store visit.</DialogDescription>
                                </DialogHeader>
                                <ScrollArea className="flex-1 pr-4">
                                  <div className="space-y-6 py-4">
                                    {analysis.categorizedIngredients.map((cat, i) => (
                                      <div key={i} className="space-y-3">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-primary bg-primary/5 px-3 py-1 rounded-md inline-block">
                                          {cat.category}
                                        </h4>
                                        <div className="space-y-2">
                                          {cat.items.map((item, j) => (
                                            <div key={j} className="flex items-center space-x-3 group">
                                              <Checkbox 
                                                id={`item-${i}-${j}`} 
                                                checked={checkedItems[`${i}-${j}`]}
                                                onCheckedChange={() => toggleItem(`${i}-${j}`)}
                                                className="rounded-md border-muted-foreground/30 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                              />
                                              <label 
                                                htmlFor={`item-${i}-${j}`}
                                                className={cn(
                                                  "text-sm font-medium leading-none cursor-pointer transition-all",
                                                  checkedItems[`${i}-${j}`] ? "text-muted-foreground line-through" : "text-foreground"
                                                )}
                                              >
                                                {item}
                                              </label>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </ScrollArea>
                                <DialogFooter className="pt-4 border-t">
                                  <Button className="w-full rounded-full">
                                    <Download className="w-4 h-4 mr-2" /> Export to Notes
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                        <p className="text-xl text-muted-foreground leading-relaxed italic">
                          "{analysis.description}"
                        </p>
                      </div>

                      {/* Nutri-Score & Summary */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        <Card className="md:col-span-4 bg-secondary/30 border-none rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4">
                          <div className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Nutri-Score</div>
                          <div className="flex items-end gap-1">
                            {['A', 'B', 'C', 'D', 'E'].map((grade) => (
                              <div 
                                key={grade}
                                className={cn(
                                  "w-10 flex items-center justify-center font-bold transition-all duration-500 rounded-t-lg",
                                  analysis.healthScore.grade === grade 
                                    ? "h-16 text-2xl shadow-lg ring-2 ring-offset-2 ring-offset-background" 
                                    : "h-10 text-xs opacity-40",
                                  grade === 'A' && "bg-[#008b4c] text-white",
                                  grade === 'B' && "bg-[#80bc29] text-white",
                                  grade === 'C' && "bg-[#fccb12] text-black",
                                  grade === 'D' && "bg-[#ee8100] text-white",
                                  grade === 'E' && "bg-[#e63e11] text-white",
                                  analysis.healthScore.grade === grade && grade === 'A' && "ring-[#008b4c]",
                                  analysis.healthScore.grade === grade && grade === 'B' && "ring-[#80bc29]",
                                  analysis.healthScore.grade === grade && grade === 'C' && "ring-[#fccb12]",
                                  analysis.healthScore.grade === grade && grade === 'D' && "ring-[#ee8100]",
                                  analysis.healthScore.grade === grade && grade === 'E' && "ring-[#e63e11]"
                                )}
                              >
                                {grade}
                              </div>
                            ))}
                          </div>
                          <div className="space-y-1">
                            <div className="text-2xl font-bold">{analysis.healthScore.score}/100</div>
                            <p className="text-xs text-muted-foreground font-medium">{analysis.healthScore.reasoning}</p>
                          </div>
                        </Card>

                        <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <Card className="bg-primary/5 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <Flame className="w-5 h-5 text-primary mb-1" />
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.calories, 'energy')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Energy</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.protein, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Protein</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.carbs, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Carbs</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.fat, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Fat</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.fiber, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Fiber</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.sugar, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Sugar</span>
                          </Card>
                          <Card className="bg-secondary/50 border-none rounded-2xl p-4 flex flex-col items-center justify-center text-center col-span-2">
                            <span className="text-xl font-bold">{formatNutrient(analysis.nutritionalInfo.saturatedFat, 'mass')}</span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Sat. Fat</span>
                          </Card>
                        </div>
                      </div>

                      {/* Main Content Tabs */}
                      <Tabs defaultValue="recipe" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 rounded-full bg-secondary/50 p-1">
                          <TabsTrigger value="recipe" className="rounded-full data-[state=active]:bg-background data-[state=active]:shadow-sm">
                            <Utensils className="w-4 h-4 mr-2" /> Recipe
                          </TabsTrigger>
                          <TabsTrigger value="chat" className="rounded-full data-[state=active]:bg-background data-[state=active]:shadow-sm">
                            <MessageSquare className="w-4 h-4 mr-2" /> AI Sous-Chef
                          </TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="recipe" className="mt-6 space-y-8">
                          <section className="space-y-4">
                            <div className="flex items-center gap-2 text-primary">
                              <ListChecks className="w-6 h-6" />
                              <h3 className="text-2xl font-heading font-semibold">Ingredients</h3>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {analysis.ingredients.map((item, i) => (
                                <Badge key={i} variant="outline" className="px-4 py-2 text-base font-normal rounded-full border-muted-foreground/20">
                                  {item}
                                </Badge>
                              ))}
                            </div>
                          </section>

                          <Separator className="bg-muted-foreground/10" />

                          <section className="space-y-4">
                            <div className="flex items-center gap-2 text-primary">
                              <Utensils className="w-6 h-6" />
                              <h3 className="text-2xl font-heading font-semibold">Preparation Steps</h3>
                            </div>
                            <div className="space-y-4">
                              {analysis.instructions.map((step, i) => (
                                <div key={i} className="flex gap-4 group">
                                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                    {i + 1}
                                  </div>
                                  <p className="text-lg leading-relaxed pt-0.5">{step}</p>
                                </div>
                              ))}
                            </div>
                          </section>
                        </TabsContent>

                        <TabsContent value="chat" className="mt-6">
                          <Card className="rounded-3xl border-none bg-secondary/20 overflow-hidden flex flex-col h-[500px]">
                            <ScrollArea className="flex-1 p-6">
                              <div className="space-y-6">
                                {chatHistory.length === 0 && (
                                  <div className="text-center py-12 space-y-4">
                                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
                                      <Bot className="w-8 h-8" />
                                    </div>
                                    <div className="space-y-2">
                                      <p className="font-heading text-xl font-semibold">Your AI Sous-Chef is ready!</p>
                                      <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                                        Ask me about substitutions, techniques, or how to make this dish healthier.
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap justify-center gap-2 pt-4">
                                      <Button variant="outline" size="sm" className="rounded-full text-xs" onClick={() => { setUserInput("Can I make this gluten-free?"); }}>"Make it gluten-free?"</Button>
                                      <Button variant="outline" size="sm" className="rounded-full text-xs" onClick={() => { setUserInput("What can I substitute for cream?"); }}>"Cream substitute?"</Button>
                                      <Button variant="outline" size="sm" className="rounded-full text-xs" onClick={() => { setUserInput("How to store leftovers?"); }}>"Storing leftovers?"</Button>
                                    </div>
                                  </div>
                                )}
                                {chatHistory.map((msg, i) => (
                                  <div key={i} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "")}>
                                    <div className={cn(
                                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                      msg.role === 'user' ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                                    )}>
                                      {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                                    </div>
                                    <div className={cn(
                                      "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                                      msg.role === 'user' ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-background border rounded-tl-none"
                                    )}>
                                      <div className="markdown-body">
                                        <ReactMarkdown>
                                          {msg.text}
                                        </ReactMarkdown>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                {isChatLoading && (
                                  <div className="flex gap-3">
                                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                                      <Bot className="w-4 h-4" />
                                    </div>
                                    <div className="bg-background border p-4 rounded-2xl rounded-tl-none flex gap-1 items-center">
                                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" />
                                    </div>
                                  </div>
                                )}
                                <div ref={chatEndRef} />
                              </div>
                            </ScrollArea>
                            <div className="p-4 bg-background border-t flex gap-2">
                              <input 
                                type="text" 
                                placeholder="Ask your Sous-Chef..."
                                className="flex-1 bg-secondary/50 border-none rounded-full px-6 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                              />
                              <Button 
                                size="icon" 
                                className="rounded-full" 
                                onClick={handleSendMessage}
                                disabled={!userInput.trim() || isChatLoading}
                              >
                                <Send className="w-4 h-4" />
                              </Button>
                            </div>
                          </Card>
                        </TabsContent>
                      </Tabs>
                    </motion.div>
                  ) : null}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t py-12 bg-secondary/30">
        <div className="container mx-auto px-4 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Utensils className="w-5 h-5" />
            <span className="font-heading font-semibold text-lg">NutriScan AI</span>
          </div>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Powered by Gemini 3 Flash. Nutritional information is estimated and should not replace professional medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
