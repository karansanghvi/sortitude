import sys
import os
import subprocess
import base64
import requests
from openpyxl import Workbook, load_workbook
from datetime import datetime

# Function to read the message IDs from the XLSX file
def read_message_ids_from_xlsx(input_xlsx_file):
    wb = load_workbook(input_xlsx_file)
    sheet = wb.active
    message_ids = []
    for row in sheet.iter_rows(min_row=2, values_only=True):
        message_id = row[sheet['A'][0].column - 1]  # Assuming 'id' is in column A
        if message_id:
            message_ids.append(message_id)
    return message_ids

# Function to decode base64 messages
def decode_base64_message(encoded_body):
    try:
        decoded_bytes = base64.urlsafe_b64decode(encoded_body.encode('ASCII'))
        decoded_message = decoded_bytes.decode('utf-8')  # Adjust if needed
        return decoded_message
    except Exception as e:
        print(f"Error decoding body: {e}")
        return "Error decoding body"

# Function to extract both plain text and HTML body from email and combine them
def get_combined_email_body(payload):
    body = ""

    if 'parts' in payload:
        # The message has multiple parts
        for part in payload['parts']:
            mime_type = part['mimeType']
            if mime_type in ['text/plain', 'text/html'] and 'data' in part['body']:
                body += decode_base64_message(part['body']['data']) + "\n"
    else:
        # Single body
        mime_type = payload['mimeType']
        if mime_type in ['text/plain', 'text/html'] and 'data' in payload['body']:
            body += decode_base64_message(payload['body']['data'])

    return body if body else "No content"

# Function to convert the email date to IST
def convert_date_to_standard_format(date_str):
    try:
        # Try to parse the date using a general format
        email_date = datetime.strptime(date_str, '%a, %d %b %Y %H:%M:%S')  # Without timezone
        # Return the date in the required format 'YYYY-MM-DDTHH:MM:SS'
        return email_date.strftime('%Y-%m-%dT%H:%M:%S')
    except ValueError:
        # Handle cases where the string doesn't match the format
        print(f"Error parsing date: {date_str}")
        return "Invalid date"

# Function to fetch email details and write them directly to XLSX
def fetch_and_store_gmail_data(access_token, input_xlsx_file, output_xlsx_file):
    message_ids = read_message_ids_from_xlsx(input_xlsx_file)
    
    # Create a new XLSX file to store output data
    wb = Workbook()
    worksheet = wb.active
    worksheet.append(['id', 'from', 'subject', 'date', 'body', 'category', 'isRead', 'isStarred', 'isArchived', 'isSpam'])

    for message_id in message_ids:
        url = f"https://gmail.googleapis.com/gmail/v1/users/me/messages/{message_id}"
        headers = {"Authorization": f"Bearer {access_token}"}
        
        response = requests.get(url, headers=headers)
        message = response.json()

        # Parse email details
        parsed_data = {}
        parsed_data['from'] = next((header['value'] for header in message['payload']['headers'] if header['name'] == 'From'), "Unknown")
        parsed_data['date'] = next((header['value'] for header in message['payload']['headers'] if header['name'] == 'Date'), "Unknown")
        parsed_data['subject'] = next((header['value'] for header in message['payload']['headers'] if header['name'] == 'Subject'), "No Subject")
        parsed_data['id'] = message_id
        
        # Convert the date to IST
        parsed_data['date'] = parsed_data['date']

        # Get the combined email body (plain text + HTML)
        parsed_data['body'] = get_combined_email_body(message['payload'])

        # Check labels for isRead, category, isStarred, etc., and use 1 or 0
        labels = message.get('labelIds', [])
        parsed_data['isRead'] = 0 if 'UNREAD' in labels else 1
        parsed_data['category'] = next((label for label in labels if label in ['CATEGORY_PRIMARY', 'CATEGORY_SOCIAL', 'CATEGORY_PROMOTIONS']), "Unknown")
        parsed_data['isStarred'] = 1 if 'STARRED' in labels else 0
        parsed_data['isArchived'] = 0 if 'INBOX' in labels else 1
        parsed_data['isSpam'] = 1 if 'SPAM' in labels else 0

        # Write directly to the XLSX file row-by-row
        worksheet.append([
            parsed_data['id'],
            parsed_data['from'],
            parsed_data['subject'],
            parsed_data['date'],
            parsed_data['body'],
            parsed_data['category'],
            parsed_data['isRead'],
            parsed_data['isStarred'],
            parsed_data['isArchived'],
            parsed_data['isSpam']
        ])

        # Save after every row addition
        wb.save(output_xlsx_file)

if __name__ == "__main__":
    access_token = sys.argv[1]  # Provide your access token here
    u_id = sys.argv[2]
    input_xlsx_file = os.path.join(os.path.dirname(__file__), '..', 'messages', f'{u_id}', 'messageIds.xlsx' )  # XLSX file containing message IDs
    output_xlsx_file = os.path.join(os.path.dirname(__file__), '..', 'messages', f'{u_id}', 'messages.xlsx' )  # Output XLSX file to save the results
    fetch_and_store_gmail_data(access_token, input_xlsx_file, output_xlsx_file)