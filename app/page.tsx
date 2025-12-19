'use client';

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import { Message, MessageContent } from '@/components/ai-elements/message';
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
} from '@/components/ai-elements/prompt-input';
import { Action, Actions } from '@/components/ai-elements/actions';
import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion';
import { Fragment, useState, useEffect, useRef, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import { Response } from '@/components/ai-elements/response';
import { CopyIcon, RefreshCcwIcon, ThumbsUpIcon, ThumbsDownIcon, SettingsIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from '@/components/ai-elements/sources';
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ai-elements/reasoning';
import { Loader } from '@/components/ai-elements/loader';
import { Questionnaire, type QuestionnaireAnswers, type QuestionnaireAnswer } from '@/components/questionnaire';
import { LandingMessage } from '@/components/landing-message';
import { OrganizationContextBar } from '@/components/organization-context-bar';
import {
  InlineCitation,
  InlineCitationCard,
  InlineCitationCardTrigger,
  InlineCitationCardBody,
  InlineCitationCarousel,
  InlineCitationCarouselContent,
  InlineCitationCarouselItem,
  InlineCitationCarouselHeader,
  InlineCitationCarouselIndex,
  InlineCitationSource,
  InlineCitationQuote,
} from '@/components/ai-elements/inline-citation';
import { ConversationHistorySidebar } from '@/components/conversation-history-sidebar';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { getUserId } from '@/lib/user-id';

const models = [
  {
    name: 'Claude 4.5 Sonnet',
    value: 'claude-sonnet-4-5-20250929',
  },
];

const PRIVACY_NOTICE_STORAGE_KEY = 'privacy_notice_accepted_v2';
const QUESTIONNAIRE_STORAGE_KEY = 'questionnaire_completed';
const QUESTIONNAIRE_ANSWERS_KEY = 'questionnaire_answers';
const LOG_CONVERSATIONS_STORAGE_KEY = 'log_conversations';

const teamSizeOptions = ['1 - Just me', '2-5', '6-15', '15+'];

const organizationTypeOptions = [
  'Individual/sole proprietor',
  'Fiscally sponsored project',
  'SparkWell participant',
  'Nonprofit (US)',
  'Nonprofit (UK)',
  'Nonprofit (other)',
  'US 501(c)(3) charity',
  'For-profit entity',
  'Not yet registered/incorporated',
];

const QUESTION_TEXTS = {
  question1: {
    main: 'Where is your organization registered?',
    subtitle: 'Optional: Do you have staff, funding, or operations elsewhere?',
  },
  question2: {
    main: 'How many people work at your organization?',
  },
  question3: {
    main: 'Which of these apply to you?',
    subtitle: '(check all that apply)',
  },
};

const ChatBotDemo = () => {
  const [showPrivacyNotice, setShowPrivacyNotice] = useState<boolean | null>(null);
  const [showQuestionnaire, setShowQuestionnaire] = useState<boolean | null>(null);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<QuestionnaireAnswers | null>(null);
  const [input, setInput] = useState('');
  const [model, setModel] = useState<string>(models[0].value);
  const [webSearch, setWebSearch] = useState(true);
  const [logConversations, setLogConversations] = useState(true);
  const [prompt, setPrompt] = useState<'default' | 'experimental'>('default');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editAnswers, setEditAnswers] = useState<{
    location?: string;
    teamSize?: string;
    organizationType?: string[];
  }>({});
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);
  const [messageFeedback, setMessageFeedback] = useState<Record<string, 'up' | 'down'>>({});

  // Use ref to avoid stale closure in onFinish callback
  const conversationIdRef = useRef<string | null>(null);

  // Load and randomize suggestions
  const [randomizedSuggestions, setRandomizedSuggestions] = useState<string[]>([]);

  // Parse questionnaire answers for context bar display
  const parsedContext = useMemo(() => {
    const result: {
      location?: string;
      teamSize?: string;
      organizationType?: string[];
    } = {};

    if (questionnaireAnswers?.answers) {
      questionnaireAnswers.answers.forEach((answer) => {
        if (answer.question.includes(QUESTION_TEXTS.question1.main)) {
          result.location = answer.answer;
        } else if (answer.question.includes(QUESTION_TEXTS.question2.main)) {
          result.teamSize = answer.answer;
        } else if (answer.question.includes(QUESTION_TEXTS.question3.main)) {
          result.organizationType = answer.answer.split(', ').filter(Boolean);
        }
      });
    }

    return result;
  }, [questionnaireAnswers]);

  useEffect(() => {
    fetch('/api/suggestions')
      .then((res) => res.json())
      .then((suggestions: string[]) => {
        // Shuffle array using Fisher-Yates algorithm
        const shuffled = [...suggestions];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        setRandomizedSuggestions(shuffled);
      })
      .catch(console.error);
  }, []);

  const { messages, sendMessage, status, setMessages } = useChat({
    onFinish: async (event) => {
      // Auto-save after assistant responds
      if (logConversations) {
        try {
          const userId = getUserId();
          if (!userId) {
            console.log('No user ID, skipping save');
            return;
          }

          console.log('Saving conversation...', {
            currentId: conversationIdRef.current,
            messageCount: event.messages.length,
          });

          const response = await fetch('/api/conversations/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversationId: conversationIdRef.current,
              messages: event.messages,
              contextMessages: questionnaireAnswers?.answers,
              userId,
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Failed to save conversation:', response.status, errorText);
            return;
          }

          const data = await response.json();
          console.log('Conversation saved:', data.conversationId);
          conversationIdRef.current = data.conversationId;
          setCurrentConversationId(data.conversationId);

          // Trigger sidebar refresh
          setSidebarRefreshKey(prev => prev + 1);
        } catch (error) {
          console.error('Failed to save conversation:', error);
          // Don't disrupt chat flow on save error
        }
      }
    },
  });

  // Check if privacy notice and questionnaire have been completed
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const privacyAccepted = localStorage.getItem(PRIVACY_NOTICE_STORAGE_KEY);
      const questionnaireCompleted = localStorage.getItem(QUESTIONNAIRE_STORAGE_KEY);
      const answers = localStorage.getItem(QUESTIONNAIRE_ANSWERS_KEY);
      const savedLogConversations = localStorage.getItem(LOG_CONVERSATIONS_STORAGE_KEY);

      setShowPrivacyNotice(privacyAccepted !== 'true');
      setShowQuestionnaire(questionnaireCompleted !== 'true');

      if (answers) {
        try {
          setQuestionnaireAnswers(JSON.parse(answers));
        } catch {
          // Ignore parse errors
        }
      }

      // Load log conversations setting (default to true if not set)
      if (savedLogConversations !== null) {
        setLogConversations(savedLogConversations === 'true');
      }
    }
  }, []);

  const handlePrivacyNoticeAccept = () => {
    localStorage.setItem(PRIVACY_NOTICE_STORAGE_KEY, 'true');
    setShowPrivacyNotice(false);
  };

  const handleQuestionnaireComplete = (answers: QuestionnaireAnswers) => {
    localStorage.setItem(QUESTIONNAIRE_STORAGE_KEY, 'true');
    localStorage.setItem(QUESTIONNAIRE_ANSWERS_KEY, JSON.stringify(answers));
    setQuestionnaireAnswers(answers);
    setShowQuestionnaire(false);
  };

  const handleQuestionnaireSkip = () => {
    localStorage.setItem(QUESTIONNAIRE_STORAGE_KEY, 'true');
    setShowQuestionnaire(false);
  };

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }

    // Only send context messages on the first message
    const isFirstMessage = messages.length === 0;

    sendMessage(
      {
        text: message.text || 'Sent with attachments',
        files: message.files
      },
      {
        body: {
          model: model,
          webSearch: webSearch,
          prompt: prompt,
          ...(isFirstMessage && questionnaireAnswers?.answers
            ? { contextMessages: questionnaireAnswers.answers }
            : {}),
        },
      },
    );
    setInput('');
  };

  const handleRegenerate = () => {
    // Find the last user message
    const lastUserMessageIndex = messages.findLastIndex(m => m.role === 'user');
    if (lastUserMessageIndex === -1) return;

    const lastUserMessage = messages[lastUserMessageIndex];

    // Extract text from the user message
    const userText = lastUserMessage.parts
      .filter((p: any) => p.type === 'text')
      .map((p: any) => p.text)
      .join('');

    // Remove messages from the last user message onwards (we'll re-send it)
    const previousMessages = messages.slice(0, lastUserMessageIndex);
    setMessages(previousMessages);

    // Re-send the user message with proper config
    sendMessage(
      { text: userText || 'Retry' },
      {
        body: {
          model: model,
          webSearch: webSearch,
          prompt: prompt,
        },
      },
    );
  };

  const handleOpenEditModal = () => {
    // Parse existing answers from questionnaireAnswers
    const parsedAnswers: {
      location?: string;
      teamSize?: string;
      organizationType?: string[];
    } = {};

    if (questionnaireAnswers?.answers) {
      questionnaireAnswers.answers.forEach((answer) => {
        if (answer.question.includes(QUESTION_TEXTS.question1.main)) {
          parsedAnswers.location = answer.answer;
        } else if (answer.question.includes(QUESTION_TEXTS.question2.main)) {
          parsedAnswers.teamSize = answer.answer;
        } else if (answer.question.includes(QUESTION_TEXTS.question3.main)) {
          parsedAnswers.organizationType = answer.answer.split(', ').filter(Boolean);
        }
      });
    }

    setEditAnswers(parsedAnswers);
    setShowEditModal(true);
  };

  const handleSaveAnswers = () => {
    // Convert editAnswers to QuestionnaireAnswers format
    const newAnswers: QuestionnaireAnswer[] = [];

    if (editAnswers.location) {
      const questionText = `${QUESTION_TEXTS.question1.main} ${QUESTION_TEXTS.question1.subtitle}`;
      newAnswers.push({ question: questionText, answer: editAnswers.location });
    }

    if (editAnswers.teamSize) {
      newAnswers.push({ question: QUESTION_TEXTS.question2.main, answer: editAnswers.teamSize });
    }

    if (editAnswers.organizationType && editAnswers.organizationType.length > 0) {
      const questionText = `${QUESTION_TEXTS.question3.main} ${QUESTION_TEXTS.question3.subtitle}`;
      newAnswers.push({ question: questionText, answer: editAnswers.organizationType.join(', ') });
    }

    // Save to localStorage and state
    const answersObj = { answers: newAnswers };
    localStorage.setItem(QUESTIONNAIRE_ANSWERS_KEY, JSON.stringify(answersObj));
    localStorage.setItem(QUESTIONNAIRE_STORAGE_KEY, 'true');
    setQuestionnaireAnswers(answersObj);
    setShowEditModal(false);
  };

  const handleClearAll = () => {
    // Clear all context data
    localStorage.removeItem(QUESTIONNAIRE_ANSWERS_KEY);
    setQuestionnaireAnswers(null);
    setEditAnswers({});
    setShowEditModal(false);
  };

  const handleLogConversationsChange = (checked: boolean) => {
    setLogConversations(checked);
    localStorage.setItem(LOG_CONVERSATIONS_STORAGE_KEY, String(checked));
  };

  // Conversation management functions
  async function loadConversation(id: string) {
    setIsLoadingConversation(true);
    try {
      const userId = getUserId();
      if (!userId) return;

      const response = await fetch(`/api/conversations/${id}`, {
        headers: { 'x-user-id': userId },
      });

      if (!response.ok) {
        console.error('Failed to load conversation');
        return;
      }

      const { conversation } = await response.json();

      conversationIdRef.current = id;
      setCurrentConversationId(id);
      setMessages(conversation.messages);
      setInput('');
      setMessageFeedback({});
    } catch (error) {
      console.error('Failed to load conversation:', error);
    } finally {
      setIsLoadingConversation(false);
    }
  }

  function startNewConversation() {
    conversationIdRef.current = null;
    setCurrentConversationId(null);
    setMessages([]);
    setInput('');
    setMessageFeedback({});
  }

  async function deleteConversation(id: string) {
    if (!confirm('Delete this conversation? This cannot be undone.')) {
      return;
    }

    try {
      const userId = getUserId();
      if (!userId) return;

      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-id': userId },
      });

      if (!response.ok) {
        console.error('Failed to delete conversation');
        return;
      }

      // If we deleted the current conversation, start a new one
      if (id === currentConversationId) {
        startNewConversation();
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  }

  async function clearAllConversations() {
    if (!confirm('Delete all conversations? This cannot be undone.')) {
      return;
    }

    try {
      const userId = getUserId();
      if (!userId) return;

      const response = await fetch('/api/conversations/clear-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        console.error('Failed to clear conversations');
        return;
      }

      startNewConversation();
    } catch (error) {
      console.error('Failed to clear conversations:', error);
    }
  }

  async function submitFeedback(messageId: string, rating: 'up' | 'down') {
    try {
      const userId = getUserId();
      if (!userId) {
        console.log('No user ID, skipping feedback');
        return;
      }

      // Update local state immediately for visual feedback
      setMessageFeedback(prev => ({ ...prev, [messageId]: rating }));

      const response = await fetch('/api/conversations/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversationIdRef.current || 'unsaved',
          messageId,
          userId,
          rating,
        }),
      });

      if (!response.ok) {
        console.error('Failed to submit feedback');
        // Revert on error
        setMessageFeedback(prev => {
          const updated = { ...prev };
          delete updated[messageId];
          return updated;
        });
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    }
  }

  // Show loading state while checking privacy notice and questionnaire status
  if (showPrivacyNotice === null || showQuestionnaire === null) {
    return null;
  }

  // Show privacy notice first if not accepted
  if (showPrivacyNotice) {
    return <LandingMessage onAccept={handlePrivacyNoticeAccept} />;
  }

  // Show questionnaire if not completed
  if (showQuestionnaire) {
    return <Questionnaire onComplete={handleQuestionnaireComplete} onSkip={handleQuestionnaireSkip} />;
  }

  return (
    <>
      <ConversationHistorySidebar
        currentConversationId={currentConversationId}
        onSelectConversation={loadConversation}
        onNewConversation={startNewConversation}
        onDeleteConversation={deleteConversation}
        onClearAll={clearAllConversations}
        refreshKey={sidebarRefreshKey}
      />
      <div className="flex-1 flex flex-col h-screen min-w-0">
        <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between gap-3 px-4 py-3 max-w-4xl mx-auto">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <h1 className="text-lg font-semibold">Aerin AI Assistant</h1>
            </div>
            <a
              href="https://claude.ai/new?q=Follow%20this%20guidance%20in%20answering%20the%20request%20below.%20https%3A%2F%2Fdocs.google.com%2Fdocument%2Fd%2F1oF6Ipg9egWorURCFTpb2HT7k4_OYbH9broj4ww_I-8w%2Fedit%3Fusp%3Dsharing%0A%0AREQUEST"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Try Aerin in Claude.ai
            </a>
          </div>
        </div>
        <OrganizationContextBar
          location={parsedContext.location}
          teamSize={parsedContext.teamSize}
          organizationType={parsedContext.organizationType}
          onEdit={handleOpenEditModal}
        />
        <div className="max-w-4xl mx-auto px-3 py-6 sm:px-6 relative size-full h-full flex-1 overflow-hidden">
          <div className="flex flex-col h-full">
        <Conversation className="h-full">
          <ConversationContent>
            {messages.map((message) => {
              const isLastMessage = message.id === messages.at(-1)?.id;
              const allText = message.parts.filter(p => p.type === 'text').map(p => p.text).join('');

              // Group parts into message blocks (text/citation sequences vs reasoning)
              const messageBlocks: Array<{ type: 'content' | 'reasoning'; parts: any[] }> = [];
              let currentContentBlock: any[] = [];

              message.parts.forEach((part: any) => {
                if (part.type === 'text' || part.type === 'citation') {
                  currentContentBlock.push(part);
                } else if (part.type === 'reasoning') {
                  // If we have accumulated content, save it
                  if (currentContentBlock.length > 0) {
                    messageBlocks.push({ type: 'content', parts: currentContentBlock });
                    currentContentBlock = [];
                  }
                  // Add reasoning as its own block
                  messageBlocks.push({ type: 'reasoning', parts: [part] });
                } else if (part.type !== 'source-url') {
                  // For other non-source-url parts, add to current content block
                  currentContentBlock.push(part);
                }
              });

              // Don't forget remaining content
              if (currentContentBlock.length > 0) {
                messageBlocks.push({ type: 'content', parts: currentContentBlock });
              }

              return (
                <div key={message.id}>
                  {message.role === 'assistant' && message.parts.filter((part) => part.type === 'source-url').length > 0 && (
                    <Sources>
                      <SourcesTrigger
                        count={
                          message.parts.filter(
                            (part) => part.type === 'source-url',
                          ).length
                        }
                      />
                      {message.parts.filter((part) => part.type === 'source-url').map((part, i) => (
                        <SourcesContent key={`${message.id}-${i}`}>
                          <Source
                            key={`${message.id}-${i}`}
                            href={part.url}
                            title={part.url}
                          />
                        </SourcesContent>
                      ))}
                    </Sources>
                  )}
                  {(() => {
                    // Track citation counter across all blocks in this message
                    let citationCounter = 0;

                    return messageBlocks.map((block, blockIdx) => {
                      if (block.type === 'content') {
                        // Collect citations and build markdown text
                        const citations: any[] = [];
                        let markdownText = '';

                        block.parts.forEach((part: any) => {
                          if (part.type === 'text') {
                            markdownText += part.text;
                          } else if (part.type === 'citation') {
                            citationCounter++;
                            citations.push({ ...part, number: citationCounter });
                            // Add inline citation as markdown link
                            markdownText += `[<sup>${citationCounter}</sup>](${part.url})`;
                          }
                        });

                        return (
                          <Fragment key={`${message.id}-block-${blockIdx}`}>
                            <Message from={message.role}>
                              <MessageContent>
                                <Response>{markdownText}</Response>

                                {/* Render citations list at the end */}
                                {citations.length > 0 && (
                                  <div className="mt-4 space-y-2 border-t pt-4">
                                    {citations.map((citation) => (
                                      <InlineCitation key={`citation-${citation.number}`} className="gap-2">
                                        <InlineCitationCard>
                                          <InlineCitationCardTrigger
                                            sources={[citation.number.toString()]}
                                            className="px-1 py-0"
                                            style={{ background: "oklch(92.9% 0.013 255.508)" }}
                                          >
                                            {citation.number}
                                          </InlineCitationCardTrigger>
                                          <InlineCitationCardBody>
                                            <InlineCitationCarousel>
                                              <InlineCitationCarouselHeader>
                                                <InlineCitationCarouselIndex />
                                              </InlineCitationCarouselHeader>
                                              <InlineCitationCarouselContent>
                                                <InlineCitationCarouselItem>
                                                  <InlineCitationSource
                                                    title={citation.title}
                                                    url={citation.url}
                                                    description={citation.description}
                                                  />
                                                  {citation.citedText && (
                                                    <InlineCitationQuote>
                                                      {citation.citedText}
                                                    </InlineCitationQuote>
                                                  )}
                                                </InlineCitationCarouselItem>
                                              </InlineCitationCarouselContent>
                                            </InlineCitationCarousel>
                                          </InlineCitationCardBody>
                                        </InlineCitationCard>
                                      </InlineCitation>
                                    ))}
                                  </div>
                                )}
                              </MessageContent>
                            </Message>
                            {message.role === 'assistant' && isLastMessage && blockIdx === messageBlocks.length - 1 && (
                              <Actions className="mt-2">
                                <Action
                                  onClick={() => handleRegenerate()}
                                  label="Retry"
                                >
                                  <RefreshCcwIcon className="size-3" />
                                </Action>
                                <Action
                                  onClick={() =>
                                    navigator.clipboard.writeText(allText)
                                  }
                                  label="Copy"
                                >
                                  <CopyIcon className="size-3" />
                                </Action>
                                <Action
                                  onClick={() => submitFeedback(message.id, 'up')}
                                  label="Thumbs up"
                                  className={messageFeedback[message.id] === 'up' ? 'bg-green-100 text-green-700' : ''}
                                >
                                  <ThumbsUpIcon className="size-3" />
                                </Action>
                                <Action
                                  onClick={() => submitFeedback(message.id, 'down')}
                                  label="Thumbs down"
                                  className={messageFeedback[message.id] === 'down' ? 'bg-red-100 text-red-700' : ''}
                                >
                                  <ThumbsDownIcon className="size-3" />
                                </Action>
                              </Actions>
                            )}
                          </Fragment>
                        );
                      } else if (block.type === 'reasoning') {
                        const part = block.parts[0];
                        const isLastBlock = blockIdx === messageBlocks.length - 1;
                        return (
                          <Reasoning
                            key={`${message.id}-block-${blockIdx}`}
                            className="w-full"
                            isStreaming={status === 'streaming' && isLastBlock && isLastMessage}
                          >
                            <ReasoningTrigger />
                            <ReasoningContent>{part.text}</ReasoningContent>
                          </Reasoning>
                        );
                      }
                      return null;
                    });
                  })()}
                </div>
              );
            })}
            {status === 'submitted' && <Loader />}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {messages.length === 0 && (
          <Suggestions className="mb-0">
            {randomizedSuggestions.map((suggestion) => (
              <Suggestion
                key={suggestion}
                suggestion={suggestion}
                onClick={() => {
                  setInput(suggestion);
                  handleSubmit({ text: suggestion });
                }}
              />
            ))}
          </Suggestions>
        )}

        <PromptInput onSubmit={handleSubmit} className="mt-4 min-w-0" globalDrop multiple>
          <PromptInputBody>
            <PromptInputAttachments>
              {(attachment) => <PromptInputAttachment data={attachment} />}
            </PromptInputAttachments>
            <PromptInputTextarea
              onChange={(e) => setInput(e.target.value)}
              value={input}
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools>
              <PromptInputActionMenu>
                <PromptInputActionMenuTrigger />
                <PromptInputActionMenuContent>
                  <PromptInputActionAddAttachments />
                </PromptInputActionMenuContent>
              </PromptInputActionMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <PromptInputButton variant="ghost">
                    <SettingsIcon size={16} />
                    <span className="hidden sm:inline">Config</span>
                  </PromptInputButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuLabel>Model</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={model} onValueChange={setModel}>
                    {models.map((modelOption) => (
                      <DropdownMenuRadioItem key={modelOption.value} value={modelOption.value}>
                        {modelOption.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Prompt</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={prompt} onValueChange={(value) => setPrompt(value as 'default' | 'experimental')}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div>
                          <DropdownMenuRadioItem value="default">Default</DropdownMenuRadioItem>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p>Prompt subjected to systematic evaluation</p>
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div>
                          <DropdownMenuRadioItem value="experimental">Experimental</DropdownMenuRadioItem>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p>Latest prompt version</p>
                      </TooltipContent>
                    </Tooltip>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="log-conversations"
                      checked={logConversations}
                      onCheckedChange={handleLogConversationsChange}
                      className="data-[state=checked]:bg-gray-400"
                    />
                    <Label htmlFor="log-conversations" className="text-sm text-muted-foreground cursor-pointer">
                      Log conversations
                    </Label>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    Logged conversations will be manually reviewed
                    <br />
                    to improve Aerin.
                  </p>
                </TooltipContent>
              </Tooltip>
            </PromptInputTools>
            <PromptInputSubmit disabled={!input && !status} status={status} />
          </PromptInputFooter>
        </PromptInput>
      </div>

      {/* Edit Questionnaire Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Organization Context</DialogTitle>
          </DialogHeader>

          <div className="space-y-8 py-4 overflow-y-auto flex-1 px-2">
            {/* Question 1: Location */}
            <div className="space-y-4 px-1">
              <div className="text-base font-semibold leading-relaxed">{QUESTION_TEXTS.question1.main}</div>
              <p className="text-sm text-muted-foreground leading-relaxed">{QUESTION_TEXTS.question1.subtitle}</p>
              <Input
                placeholder="e.g., California. Staff in US and UK"
                value={editAnswers.location || ''}
                onChange={(e) => {
                  setEditAnswers({
                    ...editAnswers,
                    location: e.target.value,
                  });
                }}
                className="h-12 text-base"
              />
            </div>

            {/* Question 2: Team Size */}
            <div className="space-y-4 px-1">
              <div className="text-base font-semibold leading-relaxed">{QUESTION_TEXTS.question2.main}</div>
              <RadioGroup
                value={editAnswers.teamSize || ''}
                onValueChange={(value) => setEditAnswers({ ...editAnswers, teamSize: value })}
                className="space-y-3"
              >
                {teamSizeOptions.map((option) => (
                  <label
                    key={option}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border p-4 cursor-pointer transition-colors',
                      'hover:bg-accent',
                      editAnswers.teamSize === option && 'border-primary bg-accent'
                    )}
                  >
                    <RadioGroupItem value={option} id={`edit-${option}`} />
                    <span className="text-base font-medium cursor-pointer flex-1">{option}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>

            {/* Question 3: Organization Type */}
            <div className="space-y-4 px-1">
              <div className="text-base font-semibold leading-relaxed">{QUESTION_TEXTS.question3.main}</div>
              <p className="text-sm text-muted-foreground leading-relaxed">{QUESTION_TEXTS.question3.subtitle}</p>
              <div className="space-y-3">
                {organizationTypeOptions.map((option) => (
                  <label
                    key={option}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border p-4 cursor-pointer transition-colors',
                      'hover:bg-accent',
                      editAnswers.organizationType?.includes(option) && 'border-primary bg-accent'
                    )}
                  >
                    <Checkbox
                      checked={editAnswers.organizationType?.includes(option) || false}
                      onCheckedChange={(checked) => {
                        const current = editAnswers.organizationType || [];
                        if (checked) {
                          setEditAnswers({
                            ...editAnswers,
                            organizationType: [...current, option],
                          });
                        } else {
                          setEditAnswers({
                            ...editAnswers,
                            organizationType: current.filter((t) => t !== option),
                          });
                        }
                      }}
                      id={`edit-${option}`}
                    />
                    <span className="text-base font-medium cursor-pointer flex-1">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t flex justify-between sm:justify-between">
            <Button variant="ghost" onClick={handleClearAll} className="text-destructive hover:text-destructive">
              Clear All
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveAnswers}>
                Save Changes
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </div>
      </div>
    </>
  );
};

export default ChatBotDemo;