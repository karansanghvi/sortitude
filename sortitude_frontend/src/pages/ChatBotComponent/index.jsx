import { Chatbot } from 'react-chatbot-kit';
import 'react-chatbot-kit/build/main.css';
import chatbotConfig from './chatbotConfig';
import MessageParser from './MessageParser';
import ActionProvider from './ActionProvider';
import { useState } from 'react';

const ChatbotComponent = ({displayPage}) => {

  // const [messages, setMessages] = useState()
  return (
    <div>
      <div style={{ width: 400, height:500 }} className={displayPage ? " block ": " hidden "}>
        <Chatbot
          config={chatbotConfig}
          messageParser={MessageParser}
          actionProvider={ActionProvider}
        />
      </div>
    </div>
  );
};

export default ChatbotComponent;
