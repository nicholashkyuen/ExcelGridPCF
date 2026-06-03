import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { FinancialPlanningGrid as FinancialPlanningGridComponent } from "./components";
import { FinancialPlan, createEmptyPlan } from "./types";

export class FinancialPlanningGridControl implements ComponentFramework.StandardControl<IInputs, IOutputs> {
    private container!: HTMLDivElement;
    private notifyOutputChanged!: () => void;
    private root!: ReactDOM.Root;
    private currentOutputData: string = "";
    private inputData: FinancialPlan | undefined;

    /**
     * Initialize the control
     */
    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary,
        container: HTMLDivElement
    ): void {
        this.container = container;
        this.notifyOutputChanged = notifyOutputChanged;

        // Add CSS class for styling
        this.container.classList.add("fp-control-container");

        // Parse initial input data if provided
        this.inputData = this.parseInputData(context.parameters.inputData?.raw);

        // Create React root
        this.root = ReactDOM.createRoot(this.container);

        // Render the React component
        this.renderReactComponent();
    }

    /**
     * Called when input properties change from host
     */
    public updateView(context: ComponentFramework.Context<IInputs>): void {
        const newInputData = this.parseInputData(context.parameters.inputData?.raw);

        // Only update if input data has changed (to avoid loops)
        if (JSON.stringify(newInputData) !== JSON.stringify(this.inputData)) {
            this.inputData = newInputData;
            this.renderReactComponent();
        }
    }

    /**
     * Return output data to the host
     */
    public getOutputs(): IOutputs {
        return {
            outputData: this.currentOutputData
        };
    }

    /**
     * Cleanup when control is destroyed
     */
    public destroy(): void {
        if (this.root) {
            this.root.unmount();
        }
    }

    /**
     * Helper to parse input data JSON
     */
    private parseInputData(rawValue: string | null | undefined): FinancialPlan | undefined {
        if (!rawValue) return undefined;
        try {
            return JSON.parse(rawValue) as FinancialPlan;
        } catch {
            console.warn("Failed to parse input data as JSON:", rawValue);
            return undefined;
        }
    }

    /**
     * Handle output changed from React component
     */
    private handleOutputChanged = (data: string): void => {
        this.currentOutputData = data;
        this.notifyOutputChanged();
    };

    /**
     * Render the React component
     */
    private renderReactComponent(): void {
        this.root.render(
            React.createElement(FinancialPlanningGridComponent, {
                initialData: this.inputData,
                notifyOutputChanged: this.handleOutputChanged
            })
        );
    }
}
