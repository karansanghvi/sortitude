import React from 'react';
import {  } from 'react-chatbot-kit';

function CatOptions() {

    const handleSendMessage = (message) => {
        const action = config.actions.sendMessage(message);
        // Assuming you have a way to trigger the bot to send the message
        // For example, if you're using `setChatbotMessages` to update the state:
        setChatbotMessages((prevMessages) => [...prevMessages, action]);
    };

    return (
        <div>
            You've Selected Categorization
            <form action="" className='flex flex-col'>
                <div><input type="checkbox" name="" id="finance" /><label htmlFor="finance">Finance </label></div>
                <div><input type="checkbox" name="" id="finance" /><label htmlFor="finance">Finance </label></div>
                <div><input type="checkbox" name="" id="finance" /><label htmlFor="finance">Finance </label></div>
                <div><input type="checkbox" name="" id="finance" /><label htmlFor="finance">Finance </label></div>
                <div><input type="checkbox" name="" id="finance" /><label htmlFor="finance">Finance </label></div>
                <button onClick={() => handleSendMessage("lol bhai!")}>click me</button>
            </form>
        </div>
    )
}

export default CatOptions