'use client'
import { useState } from "react";
import WhiteboardCell from "./WhiteboardCell";

// Render the board tile on the home page.
export default function HomePage() {
    //call backend to get user's boards
    //organize the boards into objects
    //display each board in a WhiteboardCell
    
    const cells = useState([]);
    return (
        <div>
            <WhiteboardCell />
        </div>
    );
}
