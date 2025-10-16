const welcomePageId = 1;
const servicePageId = 2;
const loadingPageId = 3;
const fetchingMailsId = 4;
const chatBotId = 5;

chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  // await chrome.storage.local.clear();
  // console.log(await chrome.storage.local.get(["accessToken",
  //     "refreshToken",
  //     "expiryTime",]));
  // return;
  // let i = 1;
  // setInterval(() => {
  //   chrome.runtime.sendMessage({
  //     pageId: i,
  //     isLogged: false
  //   });
  //   if(i === 4) i = 1;
  //   i+=1;
  // }, 1000);
  // return;
  // chrome.runtime.sendMessage({
  //   pageId:  loadingPageId,
  //   message : "We are collecting your data, you can close the browser if you wish.",
  //   isLogged: false
  // });
  // return;
  try {
    if (message.action === "logout") {
      await chrome.storage.local.clear();
      chrome.runtime.sendMessage({
        pageId: welcomePageId,
        isLogged: false,
      });
      return;
    }
    if (message.action === "pre-check") {
      console.log("In prechecking");
      try {
        await doesTokensExist();
        await isRefreshTokensExpired();
        const accessToken = await isAccessTokensExpired();
        console.log("accessToken : ", accessToken);
        await isDataBeingProcessed(accessToken);
        await displayChatBot(accessToken);
      } catch (err) {
        if (err.cause === 1) {
          // error in Token Existence
          await resolveForTokenExistence();
        } else if (err.cause === 2) {
          // if Refrest Token Expired
          await resolveForRefreshToken();
        } else if (err.cause === 4) {
          // if Access Token Expired
          await resolveForDataProcessing();
        } else {
          console.log(err);
        }
      }
      return;
    }
    if (message.action === "authorize") {
      console.log("In auth");
      try {
        await initiateWebAuthFlow();
      } catch (err) {
        console.log(err);
      }
      return;
    }
    if (message.action === "categorize") {
      const { accessToken } = await chrome.storage.local.get(["accessToken"]);
      // 1. define the necessary routes and request options:
      const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
      const route = "/sortitude/users/services/categorize";
      // 2. send a GET request to the server
      const fetchOptions = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "bearer " + accessToken,
        },
      };
      const res = await fetch(SERVER_URL + route, fetchOptions);
      if (res.status == 200) {
        const response = await res.json();
        console.log(response);
        chrome.runtime.sendMessage({
          pageId: servicePageId,
          notification: response.message,
          isLogged: true,
        });
      } else {
        throw new Error("Some error occured");
      }
    }
    if (message.action === "summarize") {
      const { accessToken } = await chrome.storage.local.get(["accessToken"]);
      // 1. define the necessary routes and request options:
      const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
      const route = "/sortitude/users/services/summarize";
      // 2. send a GET request to the server
      const fetchOptions = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "bearer " + accessToken,
        },
      };
      const res = await fetch(SERVER_URL + route, fetchOptions);
      if (res.status == 200) {
        const response = await res.json();
        console.log(response);
        chrome.runtime.sendMessage({
          pageId: servicePageId,
          notification: response.message,
          isLogged: true,
        });
      } else {
        throw new Error("Some error occured");
      }
    }
    if (message.action === "get-summary") {
      console.log("in get summary");
      
      const { accessToken } = await chrome.storage.local.get(["accessToken"]);
      // 1. define the necessary routes and request options:
      const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
      const route = "/sortitude/users/services/summary?search="+message.search;
      // 2. send a GET request to the server
      const fetchOptions = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "bearer " + accessToken,
        },
      };
      const res = await fetch(SERVER_URL + route, fetchOptions);
      if (res.status == 200) {
        const response = await res.json();
        chrome.runtime.sendMessage({
          pageId: servicePageId,
          isLogged: true,
          labelDetails : response.labelDetails,
          mailSummary : response.mailSummary
        });
      } else {
        throw new Error("Some error occured");
      }
    }
    
  } catch (error) {
    return Promise.reject(sendResponse(error));
  }
});

const initiateWebAuthFlow = async () => {
  const redirect_uri_env = chrome.runtime.getManifest().env.REDIRECT_URI;
  const client_id_env = chrome.runtime.getManifest().env.CLIENT_ID;
  const client_secret_env = chrome.runtime.getManifest().env.CLIENT_SECRET;

  chrome.identity.launchWebAuthFlow(
    {
      url:
        "https://accounts.google.com/o/oauth2/auth?" +
        `client_id=${client_id_env}&` +
        "response_type=code&" +
        `redirect_uri=${redirect_uri_env}&` +
        "scope=https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.labels&" +
        "access_type=offline&" +
        "prompt=consent",
      interactive: true,
    },
    async (redirect_url) => {
      let accessToken = null;
      try {
        // console.log("redirect url : ", redirect_url);
        if (chrome.runtime.lastError) {
          // console.error(chrome.runtime.lastError.message);
          return Promise.reject(chrome.runtime.lastError.message);
        }

        const params = new URLSearchParams(new URL(redirect_url).search);
        const authCode = params.get("code");
        const response = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            client_id: client_id_env,
            client_secret: client_secret_env,
            code: authCode,
            redirect_uri: redirect_uri_env,
            grant_type: "authorization_code",
          }),
        });
        const data = await response.json();

        accessToken = data.access_token;
        const refreshToken = data.refresh_token;
        const expiryTime = Date.now() + data.expires_in * 1000; // converts to milliseconds
        console.log("Access Token :", accessToken);
        // Save the tokens and expiry time
        chrome.storage.local.set(
          {
            accessToken: accessToken,
            refreshToken: refreshToken,
            expiryTime: expiryTime,
          },
          () => {
            // console.log("Tokens and expiry time saved successfully.");
          }
        );
      } catch (error) {
        console.error("There is an error Authorizing user", error);
      }

      console.log("Authorization completed ");

      console.log("checking for availability ");

      // if there are no errors till now :
      try {
        const { available, processed } = await checkUserExists(accessToken);
        console.log("available  : ", available, "  processed : ", processed);

        if (!available || !processed) {
          // 1. let the popup.js know, that we're fetching last 3 months mails.
          console.log("Being processed");
          chrome.runtime.sendMessage({
            pageId: loadingPageId,
            message:
              "We are collecting your data, you can close the browser if you wish.",
            isLogged: true,
          });
        } else {
          console.log("opening chat bot");
          chrome.runtime.sendMessage({
            pageId: servicePageId,
            isLogged: true,
          });
        }
      } catch (err) {}
    }
  );
};

const fetchUserMessageIds = async (
  accessToken,
  afterDate,
  mostRecentMailId
) => {
  try {
    // Define the query to get emails from 3 months back
    let nextPageToken = null;
    const query = `after:${afterDate.split("T")[0]}`;
    // Initializing count, so that only 500 mails arrive at server;
    let count = 0;
    do {
      // incrementing count
      count++;
      let GmailAPI_URL = `https://www.googleapis.com/gmail/v1/users/me/messages?q=${query}&maxResults=20`;
      if (nextPageToken) {
        GmailAPI_URL += `&pageToken=${nextPageToken}`;
      }
      // Fetch the list of messages from Gmail
      const response = await fetch(GmailAPI_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      const messagesLen = data.messages.length;
      if (!data.messages || !messagesLen) {
        console.log("No messages found.");
        return Promise.resolve(false);
      }
      console.log(data);
      console.log("working on : ", data.messages[messagesLen - 1]);

      const messageResponse = await fetch(
        `https://www.googleapis.com/gmail/v1/users/me/messages/${
          data.messages[messagesLen - 1].id
        }`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      // get the last message's information;
      const lastMessage = await messageResponse.json();

      // Extract necessary headers and details
      const internalDate = new Date(
        parseInt(lastMessage.internalDate)
      ).toISOString();

      // send messageId's to server:
      await sendMessageIdsToServer(data.messages, accessToken);

      // check to exit loop and send confirmation to server
      if (
        count === 1 ||
        compareDates(
          new Date(afterDate.split("T")[0]),
          new Date(internalDate.split("T")[0])
        )
      ) {
        console.log("All mail id's captured : ", internalDate);
        console.log("After date : ", afterDate);
        // sending fetch confirmation to server:
        await sendServerConfirmation(accessToken);
        return Promise.resolve(true);
      }
      nextPageToken = data.nextPageToken || null;
    } while (nextPageToken); // continue until there's a next page token.
  } catch (error) {
    console.error("Error fetching emails:", error);
    return Promise.resolve(false);
  }
};

const fetchUserEmails = async (accessToken, afterDate) => {
  try {
    // Define the query to get emails from 3 months back
    let nextPageToken = null;
    const query = `after:${afterDate.split("T")[0]}`;
    let sizeInKB = 0;
    let totalSizeInKb = 0;
    let totalRequestsToServer = 0;
    let totalMessagesSentToServer = 0;
    do {
      let GmailAPI_URL = `https://www.googleapis.com/gmail/v1/users/me/messages?q=${query}&maxResults=100`;
      if (nextPageToken) {
        GmailAPI_URL += `&pageToken=${nextPageToken}`;
      }
      // Fetch the list of messages from Gmail
      const response = await fetch(GmailAPI_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      if (!data.messages || data.messages.length === 0) {
        console.log("No messages found.");
        return [];
      }
      console.log(data);

      // Initialize an array to store the messages
      let emails = [];

      // Loop through each message ID and fetch details
      for (const message of data.messages) {
        const messageResponse = await fetch(
          `https://www.googleapis.com/gmail/v1/users/me/messages/${message.id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        const messageData = await messageResponse.json();

        // Extract necessary headers and details
        const headers = messageData.payload.headers;
        const from =
          headers.find((header) => header.name === "From")?.value || "";
        const subject =
          headers.find((header) => header.name === "Subject")?.value || "";
        const internalDate = new Date(
          parseInt(messageData.internalDate)
        ).toISOString();

        // Decode the body
        const body = getBodyFromParts(messageData.payload.parts);

        // Determine labels and properties
        const labels = messageData.labelIds || [];
        // console.log("Date : ", internalDate, " message id : ", message.id, " Labels : ", labels, ",  from : ", from);

        const isRead = !labels.includes("UNREAD");
        const isStarred = labels.includes("STARRED");
        const isArchived = !labels.includes("INBOX");
        const isSpam = labels.includes("SPAM");

        // Determine category based on label
        const category_pattern = new RegExp("CATEGORY_");
        const category =
          labels.find((label) => category_pattern.test(label)) ||
          "CATEGORY_OTHER";

        // Add the email details to the array
        emails.push({
          message_id: message.id, // Add unique email ID
          from,
          date: internalDate,
          subject,
          body,
          isRead,
          category,
          isStarred,
          isArchived,
          isSpam,
        });

        if (emails.length >= 2) {
          // now we check the size of emails array :
          const emailsString = JSON.stringify(emails);
          // Calculate the size in bytes
          const sizeInBytes = new TextEncoder().encode(emailsString).length;
          // Convert to KB
          sizeInKB = sizeInBytes / 1024;
          totalSizeInKb += sizeInKB;
          totalMessagesSentToServer += emails.length;
          totalRequestsToServer++;
          console.log(
            "sending messages to server: ",
            emails,
            " with size : ",
            sizeInKB
          );
          await sendMessagesToServer(emails, accessToken);
          if (
            compareDates(
              new Date(afterDate.split("T")[0]),
              new Date(emails[emails.length - 1].date.split("T")[0])
            )
          ) {
            // when the after date is greater than the date of the last mail
            console.log("The last mail captured : ", emails[emails.length - 1]);
            return;
          }
          emails = [];
        }
      }
      // checking for remaining emails :
      if (emails.length) {
        const emailsString = JSON.stringify(emails);
        const sizeInBytes = new TextEncoder().encode(emailsString).length;
        sizeInKB = sizeInBytes / 1024;
        totalSizeInKb += sizeInKB;
        totalMessagesSentToServer += emails.length;
        totalRequestsToServer++;
        console.log(
          "sending messages to server after loop : ",
          emails,
          " with size : ",
          sizeInKB
        );
        await sendMessagesToServer(emails, accessToken);
        if (
          compareDates(
            new Date(afterDate.split("T")[0]),
            new Date(emails[emails.length - 1].date.split("T")[0])
          )
        ) {
          // when the after date is greater than the date of the last mail
          console.log("The last mail captured : ", emails[emails.length - 1]);
          return;
        }
        emails = [];
      }
      nextPageToken = data.nextPageToken || null;
    } while (nextPageToken); // continue until there's a next page token.
    console.log("Total Messages Sent To server : ", totalMessagesSentToServer);
    console.log("Total requests Sent To server : ", totalRequestsToServer);
    console.log("Total size of all Messages : ", totalSizeInKb + "KB");
  } catch (error) {
    console.error("Error fetching emails:", error);
  }
};

const fetchUserEmailId = async (accessToken) => {
  try {
    // Fetch the user's profile information from the OAuth2 API
    const response = await fetch(
      "https://www.googleapis.com/oauth2/v1/userinfo?alt=json",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    // Parse the response JSON
    const data = await response.json();

    if (response.ok) {
      // Extract and return the user's email
      const email = data.email || "No email found";
      console.log("User Email ID:", email);
      return email;
    } else {
      console.error("Error fetching user email:", data.error);
      return Promise.reject(data.error);
    }
  } catch (error) {
    console.error("Error accessing the Gmail API:", error);
    return null;
  }
};

const getAfterDate = async (accessToken) => {
  console.log("In get from date");

  // 1. define the necessary routes and request options:
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/messages/from";
  // 2. send a GET request to the server
  const fetchOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
  };
  const resposne = await fetch(SERVER_URL + route, fetchOptions);
  if (resposne.ok) {
    console.log("Response OKAY", resposne.ok);

    const data = await resposne.json();
    return Promise.resolve({
      afterDate: data.afterDate,
      recentMailId: data.recentMailId,
    });
  } else {
    return new Error("Some error occured");
  }
};

const sendMessageIdsToServer = async (messageIds, accessToken) => {
  // 1. define the necessary routes and request options:
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/messages/store";
  // 2. send a POST request to the server
  const fetchOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
    body: JSON.stringify({
      messageIds,
    }),
  };
  const resposne = await fetch(SERVER_URL + route, fetchOptions);
  if (!resposne.ok) {
    return new Error("Some error occured");
  }
};

// Helper function to extract body from the parts
const getBodyFromParts = (parts) => {
  let body = "";
  if (!parts) return body;
  parts.forEach((part) => {
    if (part.body && part.body.data) {
      body += atob(part.body.data.replace(/-/g, "+").replace(/_/g, "/"));
    } else if (part.parts) {
      body += getBodyFromParts(part.parts);
    }
  });
  return body.trim();
};

const compareDates = (date1, date2) => {
  // the function returns true if date1 is older than or equal to date2
  const dateDifference = Date.parse(date1) - Date.parse(date2); // Date.parse returns an integer equivalent of date, (which is some sort of time)
  if (dateDifference >= 0) return true;
  return false;
};

const checkUserExists = async (accessToken) => {
  // 1. define the necessary routes and request options:
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/auth/";
  // 2. send a GET request to the server
  const fetchOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
  };
  const res = await fetch(SERVER_URL + route, fetchOptions);
  if (res.status == 200) {
    const response = await res.json();
    console.log(response);
    return Promise.resolve(response);
  } else {
    throw new Error("Some error occured");
  }
};

const sendServerConfirmation = async (accessToken) => {
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/messages/stored";
  // 2. send a GET request to the server
  const fetchOptions = {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
  };
  const res = await fetch(SERVER_URL + route, fetchOptions);
  if (res.status == 200) {
    return Promise.resolve(true);
  } else {
    return Promise.resolve(false);
  }
};

// ---------------------------------------------------------

const doesTokensExist = async () => {
  const { accessToken, refreshToken, expiryTime } =
    await chrome.storage.local.get([
      "accessToken",
      "refreshToken",
      "expiryTime",
    ]);
  if (!accessToken || !refreshToken || !expiryTime) {
    const err = new Error("Tokens value missing");
    err.cause = 1;
    throw err;
  }
  return Promise.resolve();
};

const isRefreshTokensExpired = async () => {
  const client_id_env = chrome.runtime.getManifest().env.CLIENT_ID;
  const client_secret_env = chrome.runtime.getManifest().env.CLIENT_SECRET;

  const { refreshToken } = await chrome.storage.local.get(["refreshToken"]);
  const gmailTokenURL = "https://oauth2.googleapis.com/token";
  const body = new URLSearchParams({
    client_id: client_id_env,
    client_secret: client_secret_env,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  try {
    const response = await fetch(gmailTokenURL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const res = await response.json();
    if (res.error) {
      const err = new Error("Refresh token is invalid or expired");
      err.cause = 2;
      throw err;
    }
    return Promise.resolve();
  } catch (err) {
    err.cause = 2;
    throw err;
  }
};

const isAccessTokensExpired = async () => {
  const { expiryTime, accessToken } = await chrome.storage.local.get([
    "expiryTime",
    "accessToken",
  ]);
  if (Date.now() > expiryTime) {
    return await resolveForAccessToken();
  }
  return Promise.resolve(accessToken);
};

const isDataBeingProcessed = async (accessToken) => {
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/auth/";
  // 2. send a GET request to the server
  const fetchOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
  };
  const res = await fetch(SERVER_URL + route, fetchOptions);
  if (res.status == 200) {
    const response = await res.json();
    if (!response.processed) {
      const err = new Error("Data is yet being processed");
      err.cause = 4;
      throw err;
    }
    return Promise.resolve();
  } else {
    throw new Error("Some error occured");
  }
};

const displayChatBot = async (accessToken) => {
  console.log("in displayChatBot");

  // 1. define the necessary routes and request options:
  const SERVER_URL = chrome.runtime.getManifest().env.SERVER_URL;
  const route = "/sortitude/users/data";
  // 2. send a GET request to the server
  const fetchOptions = {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: "bearer " + accessToken,
    },
  };
  const res = await fetch(SERVER_URL + route, fetchOptions);
  let response;
  if (res.status == 200) {
    response = await res.json();
  } else {
    throw new Error("Some error occured");
  }
  chrome.runtime.sendMessage({
    pageId: servicePageId,
    isLogged: true,
    labelDetails : response.labelDetails,
    mailSummary : response.mailSummary
  });
  return Promise.resolve(true);
};

const resolveForTokenExistence = async () => {
  console.log("in resolveForTokenExistence");

  chrome.runtime.sendMessage({
    pageId: welcomePageId,
    isLogged: false,
  });
};

const resolveForRefreshToken = async () => {
  console.log("in resolveForRefreshToken");

  chrome.runtime.sendMessage({
    pageId: welcomePageId,
    isLogged: false,
  });
};

const resolveForAccessToken = async () => {
  const client_id_env = chrome.runtime.getManifest().env.CLIENT_ID;
  const client_secret_env = chrome.runtime.getManifest().env.CLIENT_SECRET;
  try {
    const { refreshToken } = await chrome.storage.local.get(["refreshToken"]);
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: client_id_env,
        client_secret: client_secret_env,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    const res = await response.json();
    if (res.error) {
      throw new Error(res.error);
    }
    const newAccessToken = res.access_token;
    const newExpiresIn = res.expires_in; // Expiry time in seconds
    const newExpiryTime = Date.now() + newExpiresIn * 1000; // Convert to milliseconds

    if (newAccessToken) {
      // Save the new access token and expiry time in local storage
      chrome.storage.local.set(
        {
          accessToken: newAccessToken,
          expiryTime: newExpiryTime,
        },
        () => {
          console.log("Access token refreshed successfully.");
        }
      );
    } else {
      console.error("Failed to refresh access token:", res);
    }
    return Promise.resolve(newAccessToken);
  } catch (error) {
    console.error("Error refreshing access token:", error);
  }
};

const resolveForDataProcessing = async () => {
  chrome.runtime.sendMessage({
    pageId: loadingPageId,
    message:
      "We are collecting your data, you can close the browser if you wish.",
    isLogged: true,
  });
};
