import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FullnessSelector } from "@/components/FullnessSelector";
import { HelpCircle, ThumbsUp, ThumbsDown, Sparkles, Bot, CheckCircle, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CalibrationQuestion {
  field: 'amount' | 'units' | 'fullness' | 'usage_rate' | 'amount_per_use' | 'pills_per_dose' | 'days_per_week' | 'amount_clarification' | 'usage_frequency';
  question: string;
  inputType: 'number' | 'select' | 'fullness' | 'text';
  options?: Array<{ value: string | number; label: string }>;
  unit?: string;
  hint?: string;
  calibrationKey?: string; // Key to store user's choice for future reuse (STEP 5)
}

interface AICategorization {
  suggestedCategory: string;
  confidence: 'high' | 'medium' | 'low';
  reasoning: string;
  wasAICategorized: boolean;
}

interface ManufacturerRecommendation {
  recommendation: string;
  amountPerUse: number;
  amountPerUseUnit: string;
  usageRate: number;
  source: 'nih_dsld' | 'manufacturer';
}

interface SmartCalibrationFlowProps {
  questions: CalibrationQuestion[];
  onComplete: (responses: Record<string, number | string>, questionsMetadata: CalibrationQuestion[]) => void;
  productName?: string;
  productCategory?: string;
  aiCategorization?: AICategorization;
  strategySource?: 'hardcoded' | 'learned' | 'ai_generated' | 'generic_fallback' | 'optimized';
  manufacturerRecommendation?: ManufacturerRecommendation | null;
  className?: string;
}

export function SmartCalibrationFlow({ 
  questions, 
  onComplete, 
  productName,
  productCategory,
  aiCategorization,
  strategySource,
  manufacturerRecommendation,
  className 
}: SmartCalibrationFlowProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, number | string>>({});
  const [currentValue, setCurrentValue] = useState<string>("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackChoice, setFeedbackChoice] = useState<'positive' | 'negative' | null>(null);
  const [suggestedQuestions, setSuggestedQuestions] = useState("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [acceptedManufacturerRec, setAcceptedManufacturerRec] = useState(false);
  const { toast } = useToast();

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  const handleNext = () => {
    // Validate input is not blank
    if (!currentValue || currentValue.trim() === '') {
      toast({
        title: "Please provide an answer",
        description: "This field is required to continue",
        variant: "destructive",
      });
      return;
    }

    // Determine if this should be stored as string or number based on inputType
    // - 'text' inputs: always string
    // - 'select' inputs: try to parse as number, fall back to string (handles frequency)
    // - 'number' and 'fullness' inputs: always require valid number
    
    let finalValue: number | string = currentValue;
    
    if (currentQuestion.inputType === 'text') {
      // Text inputs are stored as strings
      finalValue = currentValue;
    } else if (currentQuestion.inputType === 'select') {
      // Select inputs: try number first, fall back to string (for frequency values like 'daily')
      const numValue = Number(currentValue);
      if (!isNaN(numValue)) {
        finalValue = numValue;
      } else {
        // It's a string value like 'daily', '3x_week' - store as-is
        finalValue = currentValue;
      }
    } else {
      // 'number' or 'fullness' - require valid numeric value
      const numValue = parseFloat(currentValue);
      
      if (isNaN(numValue)) {
        toast({
          title: "Invalid input",
          description: "Please enter a valid number",
          variant: "destructive",
        });
        return;
      }

      if (numValue < 0) {
        toast({
          title: "Invalid amount",
          description: "Amount cannot be negative",
          variant: "destructive",
        });
        return;
      }
      
      finalValue = numValue;
    }

    const newResponses = {
      ...responses,
      [currentQuestion.field]: finalValue
    };
    
    setResponses(newResponses);

    if (isLastQuestion) {
      // Show feedback screen before completing
      setShowFeedback(true);
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentValue("");
    }
  };

  const handleSkipFeedback = () => {
    onComplete(responses, questions);
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackChoice) {
      toast({
        title: "Please select your feedback",
        description: "Let us know if these questions made sense!",
        variant: "destructive",
      });
      return;
    }

    setIsSubmittingFeedback(true);

    try {
      const feedbackData = {
        productCategory: productCategory || 'generic',
        questionsAsked: questions,
        userFeedback: feedbackChoice,
        suggestedQuestions: suggestedQuestions || undefined,
      };

      const result = await apiRequest('POST', '/api/calibration/feedback', feedbackData);

      // Show success message
      if (result.promotionReady) {
        toast({
          title: "Thanks! This pattern is getting popular!",
          description: `${result.voteCount} users found these questions helpful. We'll hardcode this to save AI costs!`,
        });
      } else {
        toast({
          title: "Thanks for your feedback!",
          description: "Your input helps us improve the calibration experience.",
        });
      }

      // Complete the calibration flow
      onComplete(responses, questions);
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast({
        title: "Feedback submission failed",
        description: "We'll complete your calibration anyway!",
        variant: "destructive",
      });
      // Still complete even if feedback fails
      onComplete(responses, questions);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      const previousField = questions[currentQuestionIndex - 1].field;
      setCurrentValue(String(responses[previousField] || ""));
    }
  };

  const renderInput = () => {
    switch (currentQuestion.inputType) {
      case 'fullness':
        return (
          <FullnessSelector
            value={parseFloat(currentValue) || 0.5}
            onChange={(val) => setCurrentValue(String(val))}
            className="mt-4"
          />
        );

      case 'select':
        return (
          <Select value={currentValue} onValueChange={setCurrentValue}>
            <SelectTrigger 
              className="mt-4"
              data-testid={`select-${currentQuestion.field}`}
            >
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {currentQuestion.options?.map((option) => (
                <SelectItem 
                  key={option.value} 
                  value={String(option.value)}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'number':
        return (
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                placeholder="Enter amount"
                className="text-lg"
                min="0"
                step="any"
                data-testid={`input-${currentQuestion.field}`}
                autoFocus
              />
              {currentQuestion.unit && (
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  {currentQuestion.unit}
                </span>
              )}
            </div>
          </div>
        );

      default:
        return (
          <Input
            type="text"
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            className="mt-4"
            data-testid={`input-${currentQuestion.field}`}
          />
        );
    }
  };

  // Show feedback screen after completing questions
  if (showFeedback) {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <CardTitle className="text-xl">Quick Feedback</CardTitle>
          </div>
          <CardDescription className="mt-2">
            Help us improve! Did these questions make sense for {productName || 'this product'}?
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Thumbs up/down buttons */}
          <div className="grid grid-cols-2 gap-4">
            <Button
              variant={feedbackChoice === 'positive' ? 'default' : 'outline'}
              className={cn(
                "h-auto py-6 flex flex-col gap-2",
                feedbackChoice === 'positive' && "bg-green-600 hover:bg-green-700"
              )}
              onClick={() => setFeedbackChoice('positive')}
              data-testid="button-feedback-positive"
            >
              <ThumbsUp className="w-6 h-6" />
              <span className="font-medium">Yes, made sense!</span>
            </Button>

            <Button
              variant={feedbackChoice === 'negative' ? 'default' : 'outline'}
              className={cn(
                "h-auto py-6 flex flex-col gap-2",
                feedbackChoice === 'negative' && "bg-orange-600 hover:bg-orange-700"
              )}
              onClick={() => setFeedbackChoice('negative')}
              data-testid="button-feedback-negative"
            >
              <ThumbsDown className="w-6 h-6" />
              <span className="font-medium">Not quite right</span>
            </Button>
          </div>

          {/* Optional: Suggest better questions */}
          {feedbackChoice === 'negative' && (
            <div className="space-y-2">
              <Label>What questions would work better?</Label>
              <Textarea
                placeholder="Example: 'Just ask how many scoops are left' or 'Ask about the package size first'"
                value={suggestedQuestions}
                onChange={(e) => setSuggestedQuestions(e.target.value)}
                className="min-h-[100px]"
                data-testid="textarea-suggested-questions"
              />
              <p className="text-xs text-muted-foreground">
                Your suggestions help us improve for everyone!
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-4">
            <Button
              variant="ghost"
              onClick={handleSkipFeedback}
              data-testid="button-skip-feedback"
            >
              Skip
            </Button>
            
            <Button
              onClick={handleSubmitFeedback}
              disabled={isSubmittingFeedback}
              className="flex-1"
              data-testid="button-submit-feedback"
            >
              {isSubmittingFeedback ? 'Submitting...' : 'Submit & Continue'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show calibration questions
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">
              {productName ? `${productName} - Calibration` : 'Product Calibration'}
            </CardTitle>
            <CardDescription className="mt-1">
              Question {currentQuestionIndex + 1} of {questions.length}
            </CardDescription>
          </div>
          <div className="text-sm text-muted-foreground">
            {Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}%
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden mt-4">
          <div 
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
        
        {/* AI Categorization indicator */}
        {aiCategorization?.wasAICategorized && currentQuestionIndex === 0 && (
          <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-start gap-2">
              <Bot className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">AI identified this as:</span>
                  <Badge variant="secondary" className="text-xs">
                    {aiCategorization.suggestedCategory}
                  </Badge>
                  {aiCategorization.confidence === 'high' && (
                    <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {aiCategorization.reasoning}
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Strategy source indicator (subtle) */}
        {strategySource && strategySource !== 'hardcoded' && currentQuestionIndex === 0 && (
          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <Sparkles className="w-3 h-3" />
            {strategySource === 'ai_generated' && <span>AI-generated questions for this product type</span>}
            {strategySource === 'learned' && <span>Smart questions refined from similar products</span>}
            {strategySource === 'generic_fallback' && <span>General tracking questions</span>}
          </div>
        )}
        
        {/* Manufacturer Recommendation - friendly prompt */}
        {manufacturerRecommendation && currentQuestionIndex === 0 && !acceptedManufacturerRec && (
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 mt-0.5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    The manufacturer recommends {manufacturerRecommendation.recommendation}
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    Is this how you use it, or do you use a different amount?
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setAcceptedManufacturerRec(true);
                      const newResponses: Record<string, number> = {
                        amount_per_use: manufacturerRecommendation.amountPerUse,
                        usage_rate: manufacturerRecommendation.usageRate,
                      };
                      setShowFeedback(true);
                      setResponses(newResponses);
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="button-accept-manufacturer-rec"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Yes, that's what I use
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAcceptedManufacturerRec(true)}
                    className="border-blue-300 dark:border-blue-700"
                    data-testid="button-different-usage"
                  >
                    I use a different amount
                  </Button>
                </div>
                
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  {manufacturerRecommendation.source === 'nih_dsld' 
                    ? 'Source: NIH Dietary Supplement Label Database' 
                    : 'Source: Manufacturer label'}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        <div>
          <Label className="text-lg font-medium">
            {currentQuestion.question}
          </Label>
          
          {currentQuestion.hint && (
            <div className="flex items-start gap-2 mt-2 p-3 bg-muted/50 rounded-md">
              <HelpCircle className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
              <p className="text-sm text-muted-foreground">
                {currentQuestion.hint}
              </p>
            </div>
          )}

          {renderInput()}
        </div>

        <div className="flex items-center gap-3 pt-4">
          {currentQuestionIndex > 0 && (
            <Button
              variant="outline"
              onClick={handleBack}
              data-testid="button-back"
            >
              Back
            </Button>
          )}
          
          <Button
            onClick={handleNext}
            disabled={!currentValue}
            className="flex-1"
            data-testid="button-next"
          >
            {isLastQuestion ? 'Continue' : 'Next'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
